<?php

namespace App\Support;

use App\Models\StoredImage;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Saves uploaded photos on the disk named by UPLOAD_DISK.
 * "public" (default) keeps them in storage/app/public; "database" keeps them in the stored_images
 * table and serves them from /api/media/..., for hosts without a lasting disk (Vercel); "s3" uses a bucket.
 */
class ImageStore
{
    public static function disk(): string
    {
        return (string) config('filesystems.upload_disk', 'public');
    }

    /** Returns the stored path, e.g. "products/9b1d….webp". */
    public static function put(UploadedFile $file, string $folder): string
    {
        if (self::disk() === 'database') {
            $path = $folder.'/'.Str::uuid().'.'.($file->extension() ?: 'jpg');
            StoredImage::create([
                'path' => $path,
                'mime' => $file->getMimeType() ?: 'application/octet-stream',
                'size' => $file->getSize(),
                'data' => $file->get(),
            ]);

            return $path;
        }

        $path = $file->store($folder, self::disk());
        if (! $path) {
            throw new \RuntimeException('The photo could not be saved on the "'.self::disk().'" disk.');
        }

        return $path;
    }

    public static function delete(?string $path): void
    {
        if (! $path || ! str_contains($path, '/')) {
            return;
        }
        if (self::disk() === 'database') {
            StoredImage::where('path', $path)->delete();

            return;
        }
        Storage::disk(self::disk())->delete($path);
    }

    public static function url(?string $path): ?string
    {
        if (! $path) {
            return null;
        }
        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://')) {
            return $path;
        }
        if (self::disk() === 'database') {
            return url('/api/media/'.$path);
        }

        return Storage::disk(self::disk())->url($path);
    }
}
