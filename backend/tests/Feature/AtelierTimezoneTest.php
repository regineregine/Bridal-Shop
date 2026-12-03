<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** Business dates follow the atelier's local day (Asia/Manila), not UTC. */
class AtelierTimezoneTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['atelier.timezone' => 'Asia/Manila', 'atelier.booking_min_lead_days' => 1]);
        // 17:30 UTC on 3 December is 01:30 on 4 December in Manila.
        $this->travelTo(Carbon::parse('2026-12-03 17:30:00', 'UTC'));
    }

    private function booking(string $date): array
    {
        return [
            'name' => 'Ana Cruz', 'email' => 'ana@example.com', 'phone' => '09170000000',
            'appointment_date' => $date, 'appointment_time' => '10:00 AM', 'type' => 'Bridal Consultation', 'guests' => 1,
        ];
    }

    public function test_the_booking_window_starts_the_day_after_today_in_manila(): void
    {
        $this->getJson('/api/reservations/options')->assertJsonPath('first_date', '2026-12-05');

        // 4 December is already "today" in Manila, so it can't be booked.
        $this->postJson('/api/reservations', $this->booking('2026-12-04'))->assertUnprocessable()->assertJsonValidationErrors('appointment_date');
        $this->postJson('/api/reservations', $this->booking('2026-12-05'))->assertCreated();
    }

    public function test_order_numbers_carry_the_local_date(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $gown = Product::create(['name' => 'Gown', 'price' => 1000, 'category' => 'dresses', 'stock' => 2, 'sizes' => ['6'], 'image' => 'd1.jpg', 'is_active' => true]);

        $this->postJson('/api/orders', [
            'items' => [['product_id' => $gown->id, 'quantity' => 1, 'size' => '6']],
            'shipping_address' => ['first_name' => 'Ana', 'last_name' => 'Cruz', 'email' => 'ana@example.com', 'phone' => '09170000000', 'street' => '1 Main St', 'city' => 'Makati', 'province' => 'Metro Manila', 'zip' => '1200'],
            'payment_method' => 'pay_on_confirmation',
        ])->assertCreated()->assertJsonPath('order_number', fn ($n) => str_starts_with($n, 'PRM-261204-'));
    }

    public function test_the_wedding_countdown_counts_local_days(): void
    {
        $user = User::factory()->create(['wedding_date' => '2026-12-14']);
        Sanctum::actingAs($user);

        $this->getJson('/api/journey')->assertJsonPath('days_to_go', 10);
    }

    public function test_an_appointment_today_in_manila_still_counts_as_upcoming(): void
    {
        $user = User::factory()->create();
        $user->reservations()->create([
            'name' => 'Ana', 'email' => 'ana@example.com', 'phone' => '0917', 'appointment_date' => '2026-12-04',
            'appointment_time' => '4:00 PM', 'type' => 'Alterations', 'guests' => 1, 'status' => 'confirmed',
        ]);
        Sanctum::actingAs($user);

        $this->getJson('/api/journey')->assertJsonCount(1, 'upcoming_appointments');
    }
}
