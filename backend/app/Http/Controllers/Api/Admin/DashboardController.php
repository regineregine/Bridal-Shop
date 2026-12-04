<?php

namespace App\Http\Controllers\Api\Admin;

use App\Support\AtelierClock;
use App\Http\Controllers\Controller;
use App\Models\ContactMessage;
use App\Models\Order;
use App\Models\Product;
use App\Models\Reservation;
use App\Models\User;

class DashboardController extends Controller
{
    public function __invoke()
    {
        $paidStatuses = ['processing', 'ready', 'completed'];

        return [
            'orders' => [
                'total' => Order::count(),
                'pending' => Order::where('status', 'pending')->count(),
                'revenue_confirmed' => (float) Order::whereIn('status', $paidStatuses)->sum('total_price'),
                'value_pending' => (float) Order::where('status', 'pending')->sum('total_price'),
            ],
            'appointments' => [
                'pending' => Reservation::where('status', 'pending')->count(),
                'upcoming_confirmed' => Reservation::where('status', 'confirmed')->whereDate('appointment_date', '>=', AtelierClock::todayString())->count(),
            ],
            'customers' => User::where('role', 'customer')->count(),
            'products' => [
                'total' => Product::count(),
                'low_stock' => Product::where('stock', '>', 0)->where('stock', '<=', 5)->count(),
                'out_of_stock' => Product::where('stock', '<=', 0)->count(),
            ],
            'messages_new' => ContactMessage::where('status', 'new')->count(),
            'recent_orders' => Order::with('user:id,name,email')->latest()->limit(6)->get(),
            'next_appointments' => Reservation::whereIn('status', Reservation::ACTIVE_STATUSES)
                ->whereDate('appointment_date', '>=', AtelierClock::todayString())
                ->orderBy('appointment_date')->limit(6)->get(),
            'low_stock_products' => Product::where('stock', '<=', 5)->orderBy('stock')->limit(8)->get(),
        ];
    }
}
