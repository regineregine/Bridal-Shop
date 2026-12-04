<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\StoredImage;

class MediaController extends Controller
{
    /** Serves a photo saved with UPLOAD_DISK=database. Paths contain a random UUID, so they never change. */
    public function show(string $path)
    {
        $image = StoredImage::where('path', $path)->firstOrFail();

        return response($image->data, 200, [
            'Content-Type' => $image->mime,
            'Cache-Control' => 'public, max-age=31536000, immutable',
            'X-Content-Type-Options' => 'nosniff',
            'Content-Security-Policy' => "default-src 'none'",
        ]);
    }
}
