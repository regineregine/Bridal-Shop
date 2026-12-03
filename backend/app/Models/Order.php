<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Order extends Model
{
    protected $guarded = [];

    public const STATUSES = ['pending', 'processing', 'ready', 'completed', 'cancelled'];

    protected function casts(): array
    {
        return [
            'shipping_address' => 'array',
            'total_price' => 'decimal:2',
            'subtotal' => 'decimal:2',
            'shipping_fee' => 'decimal:2',
        ];
    }

    protected $hidden = ['idempotency_key'];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function items()
    {
        return $this->hasMany(OrderItem::class);
    }
}
