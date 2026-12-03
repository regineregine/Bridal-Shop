<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Services\LookService;
use Illuminate\Http\Request;

class ProductController extends Controller
{
    /**
     * Catalogue listing with optional filters. Returns a plain array (as before) so
     * existing consumers keep working.
     */
    public function index(Request $request)
    {
        $request->validate([
            'q' => 'nullable|string|max:100',
            'category' => 'nullable|string|in:'.implode(',', Product::CATEGORIES),
            'min_price' => 'nullable|numeric|min:0',
            'max_price' => 'nullable|numeric|min:0',
            'sort' => 'nullable|in:featured,price_asc,price_desc,newest,name',
            'ids' => 'nullable|string|max:500',
        ]);

        $query = Product::active();

        if ($request->filled('ids')) {
            $ids = array_filter(array_map('intval', explode(',', $request->ids)));
            $query->whereIn('id', $ids);
        }
        if ($request->filled('category')) {
            $query->where('category', $request->category);
        }
        if ($request->filled('q')) {
            $term = '%'.str_replace(['%', '_'], ['\%', '\_'], $request->q).'%';
            $query->where(fn ($q) => $q->where('name', 'like', $term)
                ->orWhere('description', 'like', $term)
                ->orWhere('material', 'like', $term));
        }
        foreach (['silhouette', 'neckline', 'fabric', 'style'] as $attr) {
            if ($request->filled($attr)) {
                $query->whereIn($attr, array_slice(explode(',', (string) $request->input($attr)), 0, 10));
            }
        }
        if ($request->filled('min_price')) {
            $query->where('price', '>=', $request->min_price);
        }
        if ($request->filled('max_price')) {
            $query->where('price', '<=', $request->max_price);
        }
        if ($request->boolean('in_stock')) {
            $query->where('stock', '>', 0);
        }
        if ($request->filled('size')) {
            $query->whereJsonContains('sizes', (string) $request->size);
        }

        match ($request->input('sort', 'featured')) {
            'price_asc' => $query->orderBy('price'),
            'price_desc' => $query->orderByDesc('price'),
            'newest' => $query->orderByDesc('created_at')->orderByDesc('id'),
            'name' => $query->orderBy('name'),
            default => $query->orderBy('id'),
        };

        return $query->get();
    }

    /** Filter options that actually exist in the catalogue. */
    public function facets(Request $request)
    {
        $base = Product::active();
        if ($request->filled('category')) {
            $base->where('category', $request->category);
        }
        $distinct = fn (string $col) => (clone $base)->whereNotNull($col)->distinct()->orderBy($col)->pluck($col);

        $sizes = (clone $base)->pluck('sizes')->flatten()->filter()->unique()
            ->sortBy(fn ($s) => is_numeric($s) ? (int) $s : 999)->values();

        return [
            'categories' => Product::active()->selectRaw('category, count(*) as count')->groupBy('category')->pluck('count', 'category'),
            'silhouettes' => $distinct('silhouette'),
            'necklines' => $distinct('neckline'),
            'fabrics' => $distinct('fabric'),
            'styles' => $distinct('style'),
            'sizes' => $sizes,
            'price' => [
                'min' => (float) (clone $base)->min('price'),
                'max' => (float) (clone $base)->max('price'),
            ],
        ];
    }

    public function show($id)
    {
        return Product::active()->findOrFail($id);
    }

    public function related($id)
    {
        $product = Product::active()->findOrFail($id);

        return Product::active()
            ->where('category', $product->category)
            ->where('id', '!=', $product->id)
            ->orderByRaw('CASE WHEN style = ? THEN 0 ELSE 1 END', [$product->style ?? ''])
            ->orderByRaw('ABS(price - ?)', [$product->price])
            ->limit(4)
            ->get();
    }

    public function completeTheLook($id, LookService $looks)
    {
        $product = Product::active()->findOrFail($id);
        if ($product->category !== 'dresses') {
            return ['veils' => [], 'accessories' => [], 'robes' => []];
        }

        return $looks->completeTheLook($product);
    }
}
