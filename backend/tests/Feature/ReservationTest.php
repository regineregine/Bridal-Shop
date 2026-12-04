<?php

namespace Tests\Feature;

use App\Models\BridalLook;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ReservationTest extends TestCase
{
    use RefreshDatabase;

    private function booking(array $overrides = []): array
    {
        return array_merge([
            'name' => 'Ana Cruz', 'email' => 'ana@example.com', 'phone' => '09170000000',
            'appointment_date' => now()->addDays(5)->toDateString(), 'appointment_time' => '10:00 AM',
            'type' => 'Bridal Consultation', 'guests' => 2,
        ], $overrides);
    }

    public function test_a_guest_can_request_an_appointment(): void
    {
        $this->postJson('/api/reservations', $this->booking())
            ->assertCreated()
            ->assertJsonPath('status', 'pending');
        $this->assertDatabaseHas('reservations', ['email' => 'ana@example.com', 'user_id' => null]);
    }

    public function test_a_signed_in_customer_is_linked_to_her_appointment(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $this->postJson('/api/reservations', $this->booking())->assertCreated();
        $this->assertDatabaseHas('reservations', ['user_id' => $user->id]);
        $this->getJson('/api/my/reservations')->assertOk()->assertJsonCount(1);
    }

    public function test_a_full_slot_cannot_be_booked_twice(): void
    {
        config(['atelier.slot_capacity' => 1]);
        $this->postJson('/api/reservations', $this->booking())->assertCreated();
        $this->postJson('/api/reservations', $this->booking(['email' => 'other@example.com']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('appointment_time');
    }

    public function test_past_dates_and_unknown_slots_are_refused(): void
    {
        $this->postJson('/api/reservations', $this->booking(['appointment_date' => now()->subDay()->toDateString()]))
            ->assertJsonValidationErrors('appointment_date');
        $this->postJson('/api/reservations', $this->booking(['appointment_time' => '3:17 AM']))
            ->assertJsonValidationErrors('appointment_time');
    }

    public function test_someone_elses_saved_look_cannot_be_attached(): void
    {
        $look = BridalLook::create(['user_id' => User::factory()->create()->id, 'name' => 'Hers']);
        Sanctum::actingAs(User::factory()->create());
        $this->postJson('/api/reservations', $this->booking(['bridal_look_id' => $look->id]))
            ->assertJsonValidationErrors('bridal_look_id');
    }
}
