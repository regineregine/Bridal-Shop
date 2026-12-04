<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_routes_require_the_admin_role(): void
    {
        $this->getJson('/api/admin/dashboard')->assertUnauthorized();

        Sanctum::actingAs(User::factory()->create());
        $this->getJson('/api/admin/dashboard')->assertForbidden();
        $this->getJson('/api/admin/orders')->assertForbidden();
    }

    public function test_role_cannot_be_set_through_registration(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Mallory', 'email' => 'm@example.com', 'password' => 'a-long-password-1', 'password_confirmation' => 'a-long-password-1', 'role' => 'admin',
        ])->assertSuccessful();
        $this->assertDatabaseHas('users', ['email' => 'm@example.com', 'role' => 'customer']);
    }

    public function test_an_admin_can_open_the_dashboard(): void
    {
        $admin = User::factory()->create();
        $admin->forceFill(['role' => 'admin'])->save();
        Sanctum::actingAs($admin);
        $this->getJson('/api/admin/dashboard')->assertOk();
    }
}
