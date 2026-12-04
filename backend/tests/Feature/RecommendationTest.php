<?php

namespace Tests\Feature;

use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RecommendationTest extends TestCase
{
    use RefreshDatabase;

    public function test_matching_gowns_come_with_reasons_and_respect_the_budget(): void
    {
        $base = ['category' => 'dresses', 'stock' => 2, 'image' => 'd1.jpg', 'is_active' => true, 'sizes' => ['4']];
        Product::create($base + ['name' => 'Romantic A', 'price' => 40000, 'style' => 'romantic', 'silhouette' => 'A-Line']);
        Product::create($base + ['name' => 'Romantic costly', 'price' => 900000, 'style' => 'romantic', 'silhouette' => 'A-Line']);
        Product::create($base + ['name' => 'Minimal sheath', 'price' => 40000, 'style' => 'minimalist', 'silhouette' => 'Mermaid']);

        $res = $this->postJson('/api/recommendations', ['personal_style' => 'romantic', 'silhouette' => 'A-Line', 'budget' => array_key_first(\App\Services\RecommendationService::BUDGETS)])
            ->assertOk();

        $names = collect($res->json('matches'))->pluck('product.name');
        $this->assertContains('Romantic A', $names);
        $this->assertNotContains('Minimal sheath', $names);
        $this->assertNotEmpty($res->json('matches.0.reasons'));
    }

    public function test_unknown_answers_are_rejected(): void
    {
        $this->postJson('/api/recommendations', ['personal_style' => 'gothic'])->assertUnprocessable();
    }
}
