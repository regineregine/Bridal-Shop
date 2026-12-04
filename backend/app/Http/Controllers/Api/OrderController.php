<?php

namespace App\Http\Controllers\Api;

use App\Support\AtelierClock;
use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Notifications\OrderPlaced;
use App\Support\CustomerMail;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    /** The only payment flow the shop supports: the atelier confirms the order and arranges payment. */
    public const PAYMENT_METHODS = ['pay_on_confirmation'];

    /** What checkout offers: delivery fee and the supported payment flow. */
    public function options()
    {
        return [
            'shipping_fee' => (float) config('atelier.shipping_fee', 0),
            'payment_methods' => [[
                'key' => 'pay_on_confirmation',
                'label' => 'Pay after the atelier confirms your order',
                'description' => 'No card details are taken online. The atelier contacts you to arrange payment once your order is confirmed.',
            ]],
        ];
    }

    public function index(Request $request)
    {
        return $request->user()->orders()->with('items.product')->latest()->get();
    }

    public function show(Request $request, $id)
    {
        return $request->user()->orders()->with('items.product')->findOrFail($id);
    }

    /**
     * Prices, totals and stock are taken from the database, never from the request.
     * An Idempotency-Key header makes a repeated submit return the first order instead of a duplicate.
     */
    public function store(Request $request)
    {
        $data = $request->validate([
            'items' => 'required|array|min:1|max:30',
            'items.*.product_id' => 'required|integer|exists:products,id',
            'items.*.quantity' => 'required|integer|min:1|max:20',
            'items.*.size' => 'nullable|string|max:20',
            'shipping_address' => 'required|array',
            'shipping_address.first_name' => 'required|string|max:100',
            'shipping_address.last_name' => 'required|string|max:100',
            'shipping_address.email' => 'required|email|max:255',
            'shipping_address.phone' => 'required|string|max:30',
            'shipping_address.street' => 'required|string|max:255',
            'shipping_address.barangay' => 'nullable|string|max:255',
            'shipping_address.city' => 'required|string|max:255',
            'shipping_address.province' => 'required|string|max:255',
            'shipping_address.zip' => 'required|string|max:20',
            'payment_method' => 'required|in:'.implode(',', self::PAYMENT_METHODS),
            'notes' => 'nullable|string|max:1000',
        ]);

        $user = $request->user();
        $key = $request->header('Idempotency-Key');
        if ($key) {
            $key = substr($key, 0, 80);
            $existing = $user->orders()->where('idempotency_key', $key)->first();
            if ($existing) {
                return response()->json($existing->load('items.product'), 200);
            }
        }

        // Merge duplicate lines so stock is checked against the combined quantity.
        $lines = collect($data['items'])
            ->groupBy(fn ($i) => $i['product_id'].'|'.($i['size'] ?? ''))
            ->map(fn ($g) => ['product_id' => $g[0]['product_id'], 'size' => $g[0]['size'] ?? null, 'quantity' => $g->sum('quantity')])
            ->values();

        $order = DB::transaction(function () use ($lines, $data, $user, $key) {
            $products = Product::whereIn('id', $lines->pluck('product_id')->unique())
                ->lockForUpdate()->get()->keyBy('id');

            $needed = $lines->groupBy('product_id')->map->sum('quantity');
            $errors = [];
            foreach ($needed as $productId => $qty) {
                $p = $products[$productId];
                if (! $p->is_active || $p->stock < $qty) {
                    $errors["items.$productId"] = $p->stock > 0
                        ? "Only {$p->stock} of {$p->name} left. Lower the quantity to continue."
                        : "{$p->name} is no longer available. Remove it from your bag to continue.";
                }
            }
            foreach ($lines as $line) {
                $p = $products[$line['product_id']];
                $sizes = $p->sizes ?: ['One Size'];
                $size = $line['size'] ?: (count($sizes) === 1 ? $sizes[0] : null);
                if (! $size || ! in_array($size, $sizes, true)) {
                    $errors["items.{$p->id}.size"] = "Choose an available size for {$p->name}.";
                }
            }
            if ($errors) {
                throw ValidationException::withMessages($errors);
            }

            $subtotal = $lines->sum(fn ($l) => (float) $products[$l['product_id']]->price * $l['quantity']);
            $shipping = (float) config('atelier.shipping_fee', 0);

            $order = Order::create([
                'order_number' => 'PRM-'.AtelierClock::now()->format('ymd').'-'.strtoupper(Str::random(5)),
                'user_id' => $user->id,
                'status' => 'pending',
                'subtotal' => $subtotal,
                'shipping_fee' => $shipping,
                'total_price' => $subtotal + $shipping,
                'shipping_address' => $data['shipping_address'],
                'payment_status' => 'pending',
                'payment_method' => $data['payment_method'],
                'notes' => $data['notes'] ?? null,
                'idempotency_key' => $key,
            ]);

            foreach ($lines as $line) {
                $p = $products[$line['product_id']];
                $sizes = $p->sizes ?: ['One Size'];
                OrderItem::create([
                    'order_id' => $order->id,
                    'product_id' => $p->id,
                    'product_name' => $p->name,
                    'quantity' => $line['quantity'],
                    'price' => $p->price,
                    'size' => $line['size'] ?: $sizes[0],
                ]);
            }
            foreach ($needed as $productId => $qty) {
                $products[$productId]->decrement('stock', $qty);
            }

            return $order;
        });

        CustomerMail::send($order->shipping_address['email'] ?? $user->email, new OrderPlaced($order));

        return response()->json($order->load('items.product'), 201);
    }

    /** Customers can cancel an order while it is still pending; stock is returned. */
    public function cancel(Request $request, $id)
    {
        $order = $request->user()->orders()->findOrFail($id);
        if ($order->status !== 'pending') {
            return response()->json(['message' => 'Only pending orders can be cancelled. Contact the atelier for help with this order.'], 422);
        }
        self::cancelAndRestock($order);

        return $order->fresh()->load('items.product');
    }

    public static function cancelAndRestock(Order $order): void
    {
        DB::transaction(function () use ($order) {
            $order->refresh();
            if ($order->status === 'cancelled') {
                return;
            }
            foreach ($order->items as $item) {
                Product::where('id', $item->product_id)->increment('stock', $item->quantity);
            }
            $order->update(['status' => 'cancelled']);
        });
    }
}
