<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\StoredImage;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** UPLOAD_DISK=database: photos live in the stored_images table, for hosts without a lasting disk. */
class ImageStoreTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['filesystems.upload_disk' => 'database']);
    }

    private function admin(): User
    {
        $admin = User::factory()->create();
        $admin->forceFill(['role' => 'admin'])->save();

        return $admin;
    }

    public function test_an_admin_product_photo_is_stored_in_the_database_and_served(): void
    {
        Sanctum::actingAs($this->admin());

        $created = $this->post('/api/admin/products', [
            'name' => 'Test gown', 'price' => 1000, 'category' => 'dresses', 'stock' => 1,
            'image_file' => UploadedFile::fake()->image('gown.jpg', 40, 60),
        ], ['Accept' => 'application/json'])->assertCreated();

        $path = $created->json('image');
        $this->assertStringStartsWith('products/', $path);
        $this->assertDatabaseHas('stored_images', ['path' => $path, 'mime' => 'image/jpeg']);
        $this->assertStringEndsWith('/api/media/'.$path, $created->json('image_url'));

        $this->get('/api/media/'.$path)
            ->assertOk()
            ->assertHeader('Content-Type', 'image/jpeg')
            ->assertHeader('X-Content-Type-Options', 'nosniff');
    }

    public function test_replacing_or_deleting_a_product_photo_removes_the_old_bytes(): void
    {
        Sanctum::actingAs($this->admin());
        $id = $this->post('/api/admin/products', [
            'name' => 'Veil', 'price' => 500, 'category' => 'veils', 'stock' => 1,
            'image_file' => UploadedFile::fake()->image('a.png'),
        ], ['Accept' => 'application/json'])->json('id');
        $first = Product::find($id)->image;

        $this->post("/api/admin/products/{$id}", [
            'image_file' => UploadedFile::fake()->image('b.png'),
        ], ['Accept' => 'application/json'])->assertOk();
        $this->assertDatabaseMissing('stored_images', ['path' => $first]);
        $second = Product::find($id)->image;
        $this->assertNotSame($first, $second);

        $this->deleteJson("/api/admin/products/{$id}")->assertNoContent();
        $this->assertSame(0, StoredImage::count());
    }

    public function test_a_profile_photo_is_stored_and_its_url_returned(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $res = $this->post('/api/user/profile', [
            'name' => $user->name, 'email' => $user->email,
            'profile_img' => UploadedFile::fake()->image('me.webp'),
        ], ['Accept' => 'application/json'])->assertOk();

        $url = $res->json('user.profile_img_url');
        $this->assertStringContainsString('/api/media/profile-uploads/', $url);
        $this->get(parse_url($url, PHP_URL_PATH))->assertOk();
    }

    public function test_unknown_or_malformed_media_paths_are_not_found(): void
    {
        $this->get('/api/media/products/missing.jpg')->assertNotFound();
        $this->get('/api/media/..%2F..%2F.env')->assertNotFound();
    }
}
