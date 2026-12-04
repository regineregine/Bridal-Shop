<?php

namespace App\Http\Controllers\Api\Admin;

use App\Support\AtelierClock;
use App\Http\Controllers\Controller;
use App\Models\Reservation;
use App\Notifications\AppointmentStatusChanged;
use App\Support\CustomerMail;
use Illuminate\Http\Request;

class ReservationAdminController extends Controller
{
    public function index(Request $request)
    {
        $q = Reservation::with('products', 'bridalLook.products')->orderBy('appointment_date')->orderBy('id');
        if ($request->filled('status')) {
            $q->where('status', $request->status);
        }
        if ($request->boolean('upcoming')) {
            $q->whereDate('appointment_date', '>=', AtelierClock::todayString());
        }

        return $q->limit(300)->get()->each->makeVisible('admin_notes');
    }

    public function update(Request $request, Reservation $reservation)
    {
        $data = $request->validate([
            'status' => 'sometimes|in:'.implode(',', Reservation::STATUSES),
            'admin_notes' => 'nullable|string|max:2000',
        ]);
        $before = $reservation->status;
        $reservation->update($data);
        if ($reservation->status !== $before && in_array($reservation->status, ['confirmed', 'cancelled'], true)) {
            CustomerMail::send($reservation->email, new AppointmentStatusChanged($reservation));
        }

        return $reservation->fresh()->load('products')->makeVisible('admin_notes');
    }
}
