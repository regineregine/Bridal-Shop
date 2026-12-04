<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\Request;

class OrderAdminController extends Controller
{
    public function index(Request $request)
    {
        $q = Order::with(['user:id,name,email', 'items.product'])->latest();
        if ($request->filled('status')) {
            $q->where('status', $request->status);
        }

        return $q->limit(200)->get();
    }

    public function update(Request $request, Order $order)
    {
        $data = $request->validate([
            'status' => 'sometimes|in:'.implode(',', Order::STATUSES),
            'payment_status' => 'sometimes|in:pending,paid,refunded',
        ]);
        if (($data['status'] ?? null) === 'cancelled' && $order->status !== 'cancelled') {
            OrderController::cancelAndRestock($order);
            unset($data['status']);
        } elseif ($order->status === 'cancelled' && isset($data['status']) && $data['status'] !== 'cancelled') {
            return response()->json(['message' => 'A cancelled order can\'t be reopened because its stock was returned. Ask the customer to order again.'], 422);
        }
        if ($data) {
            $order->update($data);
        }

        return $order->fresh()->load(['user:id,name,email', 'items.product']);
    }
}
