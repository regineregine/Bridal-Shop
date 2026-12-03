<?php

namespace App\Models;

use App\Support\ImageStore;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * Mass-assignable attributes. "role" is deliberately not listed: it can only be
     * changed by code (seeders, the promise:make-admin command), never by a request.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'contact_number',
        'address',
        'city',
        'zip',
        'country',
        'gender',
        'date_of_birth',
        'profile_img',
        'province',
        'barangay',
        'card_holder_name',
        'card_last_four',
        'card_expiry',
        'card_type',
        'wedding_date',
        'wedding_venue',
    ];

    /** @var list<string> */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected $appends = ['is_admin', 'profile_img_url'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'wedding_date' => 'date:Y-m-d',
            'date_of_birth' => 'date:Y-m-d',
        ];
    }

    public function getProfileImgUrlAttribute(): ?string
    {
        return ImageStore::url($this->profile_img);
    }

    public function getIsAdminAttribute(): bool
    {
        return $this->role === 'admin';
    }

    public function orders()
    {
        return $this->hasMany(Order::class);
    }

    public function reservations()
    {
        return $this->hasMany(Reservation::class);
    }

    public function favorites()
    {
        return $this->hasMany(Favorite::class);
    }

    public function bridalLooks()
    {
        return $this->hasMany(BridalLook::class);
    }

    public function styleProfile()
    {
        return $this->hasOne(StyleProfile::class);
    }

    public function journeyMilestones()
    {
        return $this->hasMany(JourneyMilestone::class);
    }
}
