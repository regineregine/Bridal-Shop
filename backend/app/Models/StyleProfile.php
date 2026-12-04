<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StyleProfile extends Model
{
    protected $fillable = ['user_id', 'answers'];

    protected function casts(): array
    {
        return ['answers' => 'array'];
    }
}
