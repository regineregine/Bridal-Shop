<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ProductAdminController extends Controller
{
    public function index(Request $request)
    {
        $q = Product::query()->orderBy('category')->orderBy('name');
        if ($request->filled('q')) {
            $q->where('name', 'like', '%'.$request->q.'%');
        }
        if ($request->filled('category')) {
            $q->where('category', $request->category);
        }

        return $q->get();
    }

    public function store(Request $request)
    {
        $data = $this->validated($request, true);
        $product = Product::create($data);

        return response()->json($product, 201);
    }

    public function update(Request $request, Product $product)
    {
        $data = $this->validated($request, false);
        if (isset($data['image']) && $product->image && str_contains($product->image, '/')) {
            Storage::disk(config('filesystems.product_disk', 'public'))->delete($product->image);
        }
        $product->update($data);

        return $product->fresh();
    }

    /** Products in past orders are archived (hidden from the shop) instead of deleted, to keep order history intact. */
    public function destroy(Product $product)
    {
        if (\App\Models\OrderItem::where('product_id', $product->id)->exists()) {
            $product->update(['is_active' => false]);

            return response()->json(['archived' => true, 'message' => 'This piece has orders, so it was hidden from the shop instead of deleted.']);
        }
        if ($product->image && str_contains($product->image, '/')) {
            Storage::disk(config('filesystems.product_disk', 'public'))->delete($product->image);
        }
        $product->delete();

        return response()->noContent();
    }

    private function validated(Request $request, bool $creating): array
    {
        $req = $creating ? 'required' : 'sometimes|required';
        $data = $request->validate([
            'name' => "$req|string|max:255",
            'description' => 'nullable|string|max:5000',
            'price' => "$req|numeric|min:0|max:10000000",
            'material' => 'nullable|string|max:500',
            'category' => "$req|in:".implode(',', Product::CATEGORIES),
            'stock' => "$req|integer|min:0|max:100000",
            'silhouette' => 'nullable|string|max:60',
            'neckline' => 'nullable|string|max:60',
            'fabric' => 'nullable|string|max:60',
            'style' => 'nullable|in:'.implode(',', Product::STYLES),
            'coverage' => 'nullable|in:minimal,moderate,full',
            'sizes' => 'nullable|string|max:200',
            'is_active' => 'nullable|boolean',
            'image_file' => ($creating ? 'required_without:image' : 'nullable').'|image|mimes:jpg,jpeg,png,webp|max:4096',
            'image' => 'nullable|string|max:255|regex:/^[A-Za-z0-9._-]+$/',
        ]);

        if (array_key_exists('sizes', $data)) {
            $sizes = array_values(array_filter(array_map('trim', explode(',', (string) $data['sizes']))));
            $data['sizes'] = $sizes ?: ['One Size'];
        }
        if ($request->hasFile('image_file')) {
            $data['image'] = $request->file('image_file')->store('products', config('filesystems.product_disk', 'public'));
        }
        unset($data['image_file']);

        return $data;
    }
}
