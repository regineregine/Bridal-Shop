<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class Product extends Model
{
    protected $fillable = [
        'name', 'description', 'price', 'material', 'silhouette', 'neckline', 'fabric',
        'style', 'coverage', 'sizes', 'image', 'gallery', 'category', 'stock', 'is_active',
    ];

    protected $appends = ['image_url', 'in_stock'];

    public const CATEGORIES = ['dresses', 'veils', 'accessories', 'robes'];

    public const STYLES = ['romantic', 'minimalist', 'classic', 'royal', 'bohemian'];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'stock' => 'integer',
            'sizes' => 'array',
            'gallery' => 'array',
            'is_active' => 'boolean',
        ];
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    /**
     * Seeded catalogue images are bare filenames served by the frontend (/img/...).
     * Images uploaded through the admin are stored on the configured disk and get a full URL.
     */
    public function getImageUrlAttribute(): ?string
    {
        return self::resolveImage($this->image);
    }

    public static function resolveImage(?string $image): ?string
    {
        if (! $image) {
            return null;
        }
        if (str_starts_with($image, 'http://') || str_starts_with($image, 'https://')) {
            return $image;
        }
        if (str_contains($image, '/')) {
            return Storage::disk(config('filesystems.product_disk', 'public'))->url($image);
        }

        return null;
    }

    public function getInStockAttribute(): bool
    {
        return $this->is_active && $this->stock > 0;
    }
}
