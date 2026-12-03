<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password as PasswordRule;

class UserController extends Controller
{
    public function updateProfile(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users')->ignore($user->id)],
            'contact_number' => 'nullable|string|max:20',
            'gender' => 'nullable|string|in:Female,Male,Other',
            'date_of_birth' => 'nullable|date|before:today',
            'wedding_date' => 'nullable|date',
            'wedding_venue' => 'nullable|string|max:255',
            'profile_img' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
        ]);

        if ($request->hasFile('profile_img')) {
            if ($user->profile_img && Storage::disk('public')->exists($user->profile_img)) {
                Storage::disk('public')->delete($user->profile_img);
            }
            $user->profile_img = $request->file('profile_img')->store('profile-uploads', 'public');
        }

        $user->name = $validated['name'];
        $user->email = $validated['email'];
        $user->contact_number = $validated['contact_number'] ?? null;
        foreach (['gender', 'date_of_birth', 'wedding_date', 'wedding_venue'] as $field) {
            if ($request->exists($field)) {
                $user->{$field} = $validated[$field] ?? null;
            }
        }
        $user->save();

        return response()->json(['message' => 'Profile updated', 'user' => $user]);
    }

    public function updateAddress(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'address' => 'nullable|string|max:255',
            'barangay' => 'nullable|string|max:255',
            'city' => 'nullable|string|max:255',
            'province' => 'nullable|string|max:255',
            'zip' => 'nullable|string|max:20',
        ]);

        // The original handler silently ignored province and barangay; they are saved now.
        $user->fill($validated);
        $user->country = $user->country ?: 'Philippines';
        $user->save();

        return response()->json(['message' => 'Address saved', 'user' => $user]);
    }

    public function changePassword(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'current_password' => 'required',
            'new_password' => ['required', 'confirmed', PasswordRule::min(8)],
        ]);

        if (! Hash::check($validated['current_password'], $user->password)) {
            return response()->json(['message' => 'Your current password is incorrect.', 'errors' => ['current_password' => ['Your current password is incorrect.']]], 422);
        }

        $user->password = $validated['new_password'];
        $user->save();

        // Sign out other devices, keep this one.
        $current = $user->currentAccessToken();
        $user->tokens()->when($current, fn ($q) => $q->where('id', '!=', $current->id))->delete();

        return response()->json(['message' => 'Password changed']);
    }
}
