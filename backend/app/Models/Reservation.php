<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Reservation extends Model
{
    protected $guarded = [];

    public const TYPES = ['Bridal Consultation', 'Bridesmaids Consultation', 'Accessories Styling', 'Alterations'];

    public const TIME_SLOTS = ['10:00 AM', '11:30 AM', '1:00 PM', '2:30 PM', '4:00 PM'];

    public const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'];

    /** Statuses that occupy a slot. */
    public const ACTIVE_STATUSES = ['pending', 'confirmed'];

    protected $hidden = ['admin_notes'];

    protected function casts(): array
    {
        return ['appointment_date' => 'date:Y-m-d', 'guests' => 'integer'];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function products()
    {
        return $this->belongsToMany(Product::class, 'reservation_products');
    }

    public function bridalLook()
    {
        return $this->belongsTo(BridalLook::class);
    }
}
