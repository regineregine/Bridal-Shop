<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class BridalStudioTest extends TestCase
{
    use RefreshDatabase;

    public function test_looks_are_saved_in_the_database_and_private_to_their_owner(): void
    {
        $veil = Product::create(['name' => 'Veil', 'price' => 5000, 'category' => 'veils', 'stock' => 4, 'image' => 'v1.jpg']);
        $owner = User::factory()->create();
        Sanctum::actingAs($owner);

        $id = $this->postJson('/api/looks', ['name' => 'Garden ceremony'])->assertCreated()->json('id');
        $this->postJson("/api/looks/$id/items", ['product_id' => $veil->id])->assertOk()->assertJsonCount(1, 'products');
        $this->assertDatabaseHas('bridal_look_items', ['bridal_look_id' => $id, 'product_id' => $veil->id]);

        Sanctum::actingAs(User::factory()->create());
        $this->getJson("/api/looks/$id")->assertNotFound();
        $this->deleteJson("/api/looks/$id")->assertNotFound();
        $this->getJson('/api/looks')->assertOk()->assertJsonCount(0);
    }

    public function test_favorites_persist_per_customer(): void
    {
        $gown = Product::create(['name' => 'Gown', 'price' => 40000, 'category' => 'dresses', 'stock' => 1, 'image' => 'd1.jpg']);
        Sanctum::actingAs(User::factory()->create());
        $this->postJson('/api/favorites', ['product_id' => $gown->id])->assertSuccessful();
        $this->postJson('/api/favorites', ['product_id' => $gown->id])->assertSuccessful();
        $this->assertDatabaseCount('favorites', 1);
    }
}
