<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ContactMessage;
use App\Models\User;
use Illuminate\Http\Request;

class CustomerAdminController extends Controller
{
    public function index(Request $request)
    {
        $q = User::where('role', 'customer')
            ->select('id', 'name', 'email', 'contact_number', 'city', 'wedding_date', 'created_at', 'role')
            ->withCount(['orders', 'reservations', 'bridalLooks'])
            ->latest();
        if ($request->filled('q')) {
            $q->where(fn ($w) => $w->where('name', 'like', '%'.$request->q.'%')->orWhere('email', 'like', '%'.$request->q.'%'));
        }

        return $q->limit(300)->get();
    }

    public function messages()
    {
        return ContactMessage::latest()->limit(200)->get();
    }

    public function updateMessage(Request $request, ContactMessage $message)
    {
        $message->update($request->validate(['status' => 'required|in:new,read,replied']));

        return $message;
    }
}
