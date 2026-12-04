<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Favorite;
use Illuminate\Http\Request;

class FavoriteController extends Controller
{
    public function index(Request $request)
    {
        return $request->user()->favorites()->with('product')->latest()->get()
            ->pluck('product')->filter()->values();
    }

    public function store(Request $request)
    {
        $data = $request->validate(['product_id' => 'required|integer|exists:products,id']);
        Favorite::firstOrCreate(['user_id' => $request->user()->id, 'product_id' => $data['product_id']]);

        return response()->json(['product_id' => $data['product_id'], 'saved' => true], 201);
    }

    public function destroy(Request $request, $productId)
    {
        $request->user()->favorites()->where('product_id', $productId)->delete();

        return response()->json(['product_id' => (int) $productId, 'saved' => false]);
    }
}
