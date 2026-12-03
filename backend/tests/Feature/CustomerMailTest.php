<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\Reservation;
use App\Models\User;
use App\Notifications\AppointmentRequested;
use App\Notifications\AppointmentStatusChanged;
use App\Notifications\OrderPlaced;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CustomerMailTest extends TestCase
{
    use RefreshDatabase;

    private function booking(): array
    {
        return [
            'name' => 'Ana Cruz', 'email' => 'ana@example.com', 'phone' => '09170000000',
            'appointment_date' => now()->addDays(5)->toDateString(), 'appointment_time' => '10:00 AM',
            'type' => 'Bridal Consultation', 'guests' => 1,
        ];
    }

    public function test_an_appointment_request_is_acknowledged_by_email(): void
    {
        Notification::fake();
        $this->postJson('/api/reservations', $this->booking())->assertCreated();

        Notification::assertSentTo(new AnonymousNotifiable, AppointmentRequested::class,
            fn ($n, $channels, $notifiable) => $notifiable->routes['mail'] === 'ana@example.com');
    }

    public function test_the_customer_hears_when_the_atelier_confirms(): void
    {
        Notification::fake();
        $id = $this->postJson('/api/reservations', $this->booking())->json('id');
        $admin = User::factory()->create();
        $admin->forceFill(['role' => 'admin'])->save();
        Sanctum::actingAs($admin);

        $this->patchJson("/api/admin/reservations/$id", ['status' => 'confirmed'])->assertOk();
        $this->patchJson("/api/admin/reservations/$id", ['admin_notes' => 'Bring heels'])->assertOk();

        Notification::assertSentTimes(AppointmentStatusChanged::class, 1);
    }

    public function test_a_placed_order_is_acknowledged_by_email(): void
    {
        Notification::fake();
        Sanctum::actingAs(User::factory()->create());
        $gown = Product::create(['name' => 'Gown', 'price' => 40000, 'category' => 'dresses', 'stock' => 2, 'sizes' => ['4'], 'image' => 'd1.jpg']);

        $this->postJson('/api/orders', [
            'items' => [['product_id' => $gown->id, 'quantity' => 1, 'size' => '4']],
            'shipping_address' => ['first_name' => 'Ana', 'last_name' => 'Cruz', 'email' => 'ana@example.com', 'phone' => '0917', 'street' => '1 St', 'city' => 'Makati', 'province' => 'Metro Manila', 'zip' => '1200'],
            'payment_method' => 'pay_on_confirmation',
        ])->assertCreated();

        Notification::assertSentTo(new AnonymousNotifiable, OrderPlaced::class,
            fn ($n, $channels, $notifiable) => $notifiable->routes['mail'] === 'ana@example.com');
    }

    public function test_a_mail_outage_does_not_lose_the_booking(): void
    {
        config(['mail.default' => 'smtp', 'mail.mailers.smtp.host' => '127.0.0.1', 'mail.mailers.smtp.port' => 1, 'mail.mailers.smtp.timeout' => 1]);
        $this->postJson('/api/reservations', $this->booking())->assertCreated();
        $this->assertSame(1, Reservation::count());
    }
}
