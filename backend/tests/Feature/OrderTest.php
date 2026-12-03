<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class OrderTest extends TestCase
{
    use RefreshDatabase;

    private function gown(array $overrides = []): Product
    {
        return Product::create(array_merge([
            'name' => 'Test Gown', 'description' => 'A gown', 'price' => 50000, 'category' => 'dresses',
            'stock' => 3, 'sizes' => ['4', '6', '8'], 'image' => 'd1.jpg', 'is_active' => true,
        ], $overrides));
    }

    private function payload(array $items): array
    {
        return [
            'items' => $items,
            'shipping_address' => [
                'first_name' => 'Ana', 'last_name' => 'Cruz', 'email' => 'ana@example.com', 'phone' => '09170000000',
                'street' => '1 Main St', 'city' => 'Makati', 'province' => 'Metro Manila', 'zip' => '1200',
            ],
            'payment_method' => 'pay_on_confirmation',
        ];
    }

    public function test_guests_cannot_place_orders(): void
    {
        $this->postJson('/api/orders', [])->assertUnauthorized();
    }

    public function test_server_prices_the_order_and_decrements_stock(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $gown = $this->gown();

        $payload = $this->payload([['product_id' => $gown->id, 'quantity' => 2, 'size' => '6', 'price' => 1]]);
        $payload['total_price'] = 1; // ignored: the client never sets the price

        $this->postJson('/api/orders', $payload)
            ->assertCreated()
            ->assertJsonPath('status', 'pending')
            ->assertJsonPath('payment_status', 'pending');

        $this->assertDatabaseHas('orders', ['total_price' => 100000]);
        $this->assertDatabaseHas('order_items', ['product_id' => $gown->id, 'price' => 50000, 'quantity' => 2, 'size' => '6']);
        $this->assertSame(1, $gown->fresh()->stock);
    }

    public function test_the_same_idempotency_key_returns_the_same_order(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $gown = $this->gown();
        $payload = $this->payload([['product_id' => $gown->id, 'quantity' => 1, 'size' => '4']]);

        $first = $this->withHeader('Idempotency-Key', 'abc-123')->postJson('/api/orders', $payload)->assertCreated();
        $second = $this->withHeader('Idempotency-Key', 'abc-123')->postJson('/api/orders', $payload)->assertOk();

        $this->assertSame($first->json('id'), $second->json('id'));
        $this->assertDatabaseCount('orders', 1);
        $this->assertSame(2, $gown->fresh()->stock);
    }

    public function test_orders_beyond_stock_are_refused(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $gown = $this->gown(['stock' => 1]);

        $this->postJson('/api/orders', $this->payload([['product_id' => $gown->id, 'quantity' => 2, 'size' => '4']]))
            ->assertUnprocessable();
        $this->assertDatabaseCount('orders', 0);
        $this->assertSame(1, $gown->fresh()->stock);
    }

    public function test_a_size_the_gown_does_not_come_in_is_refused(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $gown = $this->gown();

        $this->postJson('/api/orders', $this->payload([['product_id' => $gown->id, 'quantity' => 1, 'size' => '22']]))
            ->assertUnprocessable();
    }

    public function test_cancelling_restocks_and_customers_only_see_their_own_orders(): void
    {
        $owner = User::factory()->create();
        Sanctum::actingAs($owner);
        $gown = $this->gown();
        $id = $this->postJson('/api/orders', $this->payload([['product_id' => $gown->id, 'quantity' => 1, 'size' => '4']]))->json('id');

        Sanctum::actingAs(User::factory()->create());
        $this->getJson("/api/orders/$id")->assertNotFound();
        $this->postJson("/api/orders/$id/cancel")->assertNotFound();

        Sanctum::actingAs($owner);
        $this->postJson("/api/orders/$id/cancel")->assertOk();
        $this->assertDatabaseHas('orders', ['id' => $id, 'status' => 'cancelled']);
        $this->assertSame(3, $gown->fresh()->stock);
    }

    public function test_the_public_reduce_stock_endpoint_is_gone(): void
    {
        $gown = $this->gown();
        $this->postJson("/api/products/{$gown->id}/reduce-stock", ['quantity' => 3]);
        $this->assertSame(3, $gown->fresh()->stock);
    }
}
