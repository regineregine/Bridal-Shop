<?php

namespace App\Http\Controllers\Api;

use App\Support\AtelierClock;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

/**
 * "My Bridal Journey". Milestones are completed by real activity; only "prepare_attire"
 * is ticked by the customer herself, because nothing in the system can observe it.
 */
class JourneyController extends Controller
{
    public const MANUAL = ['prepare_attire'];

    public function show(Request $request)
    {
        $user = $request->user();
        $manual = $user->journeyMilestones()->pluck('completed_at', 'key');

        $reservations = $user->reservations()->get();
        $active = $reservations->where('status', '!=', 'cancelled');
        $looksWithItems = $user->bridalLooks()->has('products')->count();

        $milestones = [
            ['key' => 'set_wedding_date', 'title' => 'Set your wedding date', 'done' => (bool) $user->wedding_date, 'action' => '/account?tab=details'],
            ['key' => 'discover_style', 'title' => 'Discover your bridal style', 'done' => $user->styleProfile()->exists(), 'action' => '/find-my-gown'],
            ['key' => 'save_favorites', 'title' => 'Save gowns you love', 'done' => $user->favorites()->exists(), 'action' => '/collections'],
            ['key' => 'create_look', 'title' => 'Create your bridal look', 'done' => $looksWithItems > 0, 'action' => '/studio'],
            ['key' => 'book_consultation', 'title' => 'Book a consultation', 'done' => $active->isNotEmpty(), 'action' => '/appointments'],
            ['key' => 'attend_fitting', 'title' => 'Attend your fitting', 'done' => $reservations->where('status', 'completed')->isNotEmpty(), 'action' => null,
                'hint' => 'Marked complete by the atelier after your appointment.'],
            ['key' => 'place_order', 'title' => 'Place your order', 'done' => $user->orders()->where('status', '!=', 'cancelled')->exists(), 'action' => '/bag'],
            ['key' => 'prepare_attire', 'title' => 'Prepare your wedding attire', 'done' => $manual->has('prepare_attire'), 'action' => null, 'manual' => true,
                'hint' => 'Tick this yourself once everything is pressed, packed and ready.'],
        ];

        $done = collect($milestones)->where('done', true)->count();
        $next = collect($milestones)->firstWhere('done', false);

        $today = AtelierClock::todayString();
        $upcoming = $active->filter(fn ($r) => $r->appointment_date->toDateString() >= $today)
            ->sortBy('appointment_date')->values()->take(3);

        return [
            'wedding_date' => $user->wedding_date?->toDateString(),
            'days_to_go' => $this->daysToGo($user->wedding_date?->toDateString()),
            'milestones' => $milestones,
            'completed' => $done,
            'total' => count($milestones),
            'next' => $next,
            'upcoming_appointments' => $upcoming,
        ];
    }

    public function toggle(Request $request, string $key)
    {
        abort_unless(in_array($key, self::MANUAL, true), 422, 'This step completes on its own as you go.');
        $user = $request->user();
        $existing = $user->journeyMilestones()->where('key', $key)->first();
        if ($existing) {
            $existing->delete();
        } else {
            $user->journeyMilestones()->create(['key' => $key, 'completed_at' => now()]);
        }

        return $this->show($request);
    }

    /** Whole days from today in the atelier until the wedding; null once the day has passed. */
    private function daysToGo(?string $weddingDate): ?int
    {
        if (! $weddingDate) {
            return null;
        }
        $wedding = \Carbon\CarbonImmutable::parse($weddingDate, AtelierClock::timezone())->startOfDay();
        $today = AtelierClock::today();

        return $wedding->greaterThan($today) ? (int) $today->diffInDays($wedding) : null;
    }
}
