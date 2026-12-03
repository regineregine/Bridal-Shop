<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Reservation;
use Illuminate\Http\Request;

class ReservationAdminController extends Controller
{
    public function index(Request $request)
    {
        $q = Reservation::with('products', 'bridalLook.products')->orderBy('appointment_date')->orderBy('id');
        if ($request->filled('status')) {
            $q->where('status', $request->status);
        }
        if ($request->boolean('upcoming')) {
            $q->whereDate('appointment_date', '>=', today());
        }

        return $q->limit(300)->get()->each->makeVisible('admin_notes');
    }

    public function update(Request $request, Reservation $reservation)
    {
        $data = $request->validate([
            'status' => 'sometimes|in:'.implode(',', Reservation::STATUSES),
            'admin_notes' => 'nullable|string|max:2000',
        ]);
        $reservation->update($data);

        return $reservation->fresh()->load('products')->makeVisible('admin_notes');
    }
}
