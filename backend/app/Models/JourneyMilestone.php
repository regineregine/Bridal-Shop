<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class JourneyMilestone extends Model
{
    protected $fillable = ['user_id', 'key', 'completed_at'];

    protected function casts(): array
    {
        return ['completed_at' => 'datetime'];
    }
}
