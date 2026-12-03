<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BridalLook extends Model
{
    protected $fillable = ['user_id', 'name', 'notes'];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function products()
    {
        return $this->belongsToMany(Product::class, 'bridal_look_items')->withTimestamps();
    }
}
