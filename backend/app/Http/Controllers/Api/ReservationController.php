<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Reservation;
use App\Notifications\AppointmentRequested;
use App\Support\AtelierClock;
use App\Support\CustomerMail;
use Carbon\CarbonImmutable;
use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ReservationController extends Controller
{
    /** Booking rules shown to the customer (types, slots, window). */
    public function options()
    {
        $today = AtelierClock::today();

        return [
            'types' => Reservation::TYPES,
            'time_slots' => Reservation::TIME_SLOTS,
            'slot_capacity' => config('atelier.slot_capacity'),
            'first_date' => $today->addDays(config('atelier.booking_min_lead_days'))->toDateString(),
            'last_date' => $today->addDays(config('atelier.booking_window_days'))->toDateString(),
        ];
    }

    /** Remaining capacity per slot for each day of a month (YYYY-MM). */
    public function availability(Request $request)
    {
        $request->validate(['month' => 'required|date_format:Y-m']);
        $start = CarbonImmutable::createFromFormat('Y-m-d', $request->month.'-01')->startOfDay();
        $end = $start->endOfMonth();

        $taken = Reservation::whereBetween('appointment_date', [$start->toDateString(), $end->toDateString()])
            ->whereIn('status', Reservation::ACTIVE_STATUSES)
            ->select('appointment_date', 'appointment_time', DB::raw('count(*) as c'))
            ->groupBy('appointment_date', 'appointment_time')
            ->get()
            ->groupBy(fn ($r) => $r->appointment_date->toDateString());

        $capacity = config('atelier.slot_capacity');
        [$first, $last] = $this->window();
        $days = [];
        for ($d = $start; $d <= $end; $d = $d->addDay()) {
            $key = $d->toDateString();
            $bookable = $d >= $first && $d <= $last;
            $slots = [];
            foreach (Reservation::TIME_SLOTS as $slot) {
                $used = optional($taken->get($key))->firstWhere('appointment_time', $slot)?->c ?? 0;
                $slots[$slot] = $bookable ? max(0, $capacity - $used) : 0;
            }
            $days[$key] = $slots;
        }

        return ['month' => $request->month, 'days' => $days];
    }

    public function store(Request $request)
    {
        $user = auth('sanctum')->user();
        [$first, $last] = $this->window();

        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255',
            'phone' => 'required|string|max:30',
            'appointment_date' => 'required|date_format:Y-m-d|after_or_equal:'.$first->toDateString().'|before_or_equal:'.$last->toDateString(),
            'appointment_time' => 'required|in:'.implode(',', Reservation::TIME_SLOTS),
            'type' => 'required|in:'.implode(',', Reservation::TYPES),
            'guests' => 'required|integer|min:1|max:6',
            'notes' => 'nullable|string|max:1000',
            'product_ids' => 'nullable|array|max:5',
            'product_ids.*' => 'integer|exists:products,id',
            'bridal_look_id' => 'nullable|integer',
        ], [
            'appointment_date.after_or_equal' => 'Choose a date from '.$first->format('F j').' onward.',
            'appointment_date.before_or_equal' => 'Appointments can be requested up to '.$last->format('F j, Y').'.',
        ]);

        $lookId = null;
        if (! empty($data['bridal_look_id'])) {
            // A saved look can only be attached by its owner.
            $lookId = $user?->bridalLooks()->whereKey($data['bridal_look_id'])->value('id');
            if (! $lookId) {
                throw ValidationException::withMessages(['bridal_look_id' => 'That bridal look isn\'t in your studio.']);
            }
        }

        // One booking per slot at a time. The row lock alone isn't enough on databases without gap
        // locks (TiDB), so a short cache lock on the slot serialises concurrent requests first.
        $slotLock = Cache::lock('appointment-slot:'.$data['appointment_date'].':'.$data['appointment_time'], 10);
        try {
            $reservation = $slotLock->block(5, fn () => DB::transaction(function () use ($data, $user, $lookId) {
                $used = Reservation::where('appointment_date', $data['appointment_date'])
                    ->where('appointment_time', $data['appointment_time'])
                    ->whereIn('status', Reservation::ACTIVE_STATUSES)
                    ->lockForUpdate()->count();

                if ($used >= config('atelier.slot_capacity')) {
                    throw ValidationException::withMessages(['appointment_time' => 'That time was just taken. Choose another slot.']);
                }

                $reservation = Reservation::create([
                    'user_id' => $user?->id,
                    'bridal_look_id' => $lookId,
                    'name' => $data['name'],
                    'email' => $data['email'],
                    'phone' => $data['phone'],
                    'appointment_date' => $data['appointment_date'],
                    'appointment_time' => $data['appointment_time'],
                    'type' => $data['type'],
                    'guests' => $data['guests'],
                    'notes' => $data['notes'] ?? null,
                    'status' => 'pending',
                ]);
                $reservation->products()->sync(array_unique($data['product_ids'] ?? []));

                return $reservation;
            }));
        } catch (LockTimeoutException) {
            throw ValidationException::withMessages(['appointment_time' => 'That time is being booked right now. Try again in a moment.']);
        }

        CustomerMail::send($reservation->email, new AppointmentRequested($reservation));

        return response()->json($reservation->load('products'), 201);
    }

    public function mine(Request $request)
    {
        return $request->user()->reservations()->with('products', 'bridalLook')
            ->orderByDesc('appointment_date')->get();
    }

    public function cancel(Request $request, $id)
    {
        $reservation = $request->user()->reservations()->findOrFail($id);
        if (! in_array($reservation->status, Reservation::ACTIVE_STATUSES, true)) {
            return response()->json(['message' => 'This appointment can no longer be cancelled.'], 422);
        }
        $reservation->update(['status' => 'cancelled']);

        return $reservation->load('products');
    }

    private function window(): array
    {
        $today = AtelierClock::today();

        return [
            $today->addDays(config('atelier.booking_min_lead_days')),
            $today->addDays(config('atelier.booking_window_days')),
        ];
    }
}
