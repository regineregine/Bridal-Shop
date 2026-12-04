<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BridalLook;
use Illuminate\Http\Request;

/** "My Bridal Studio" collections. Every query is scoped to the signed-in customer. */
class BridalLookController extends Controller
{
    public function index(Request $request)
    {
        return $request->user()->bridalLooks()->with('products')->latest('updated_at')->get();
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:80',
            'notes' => 'nullable|string|max:1000',
            'product_ids' => 'nullable|array|max:12',
            'product_ids.*' => 'integer|exists:products,id',
        ]);
        if ($request->user()->bridalLooks()->count() >= 20) {
            return response()->json(['message' => 'Your studio holds up to 20 looks. Remove one to add another.'], 422);
        }
        $look = $request->user()->bridalLooks()->create($data);
        $look->products()->sync(array_unique($data['product_ids'] ?? []));

        return response()->json($look->load('products'), 201);
    }

    public function show(Request $request, $id)
    {
        return $this->find($request, $id)->load('products');
    }

    public function update(Request $request, $id)
    {
        $look = $this->find($request, $id);
        $look->update($request->validate([
            'name' => 'sometimes|required|string|max:80',
            'notes' => 'nullable|string|max:1000',
        ]));

        return $look->load('products');
    }

    public function destroy(Request $request, $id)
    {
        $this->find($request, $id)->delete();

        return response()->noContent();
    }

    public function addItem(Request $request, $id)
    {
        $look = $this->find($request, $id);
        $data = $request->validate([
            'product_id' => 'required|integer|exists:products,id',
            // Optional: replace another piece in the same look (e.g. swap one veil for another).
            'replace_product_id' => 'nullable|integer',
        ]);
        if (! empty($data['replace_product_id'])) {
            $look->products()->detach($data['replace_product_id']);
        }
        if ($look->products()->count() >= 12) {
            return response()->json(['message' => 'A look holds up to 12 pieces.'], 422);
        }
        $look->products()->syncWithoutDetaching([$data['product_id']]);
        $look->touch();

        return $look->load('products');
    }

    public function removeItem(Request $request, $id, $productId)
    {
        $look = $this->find($request, $id);
        $look->products()->detach($productId);
        $look->touch();

        return $look->load('products');
    }

    private function find(Request $request, $id): BridalLook
    {
        return $request->user()->bridalLooks()->findOrFail($id);
    }
}
