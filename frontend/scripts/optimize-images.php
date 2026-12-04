<?php
/**
 * Generates responsive WebP copies of the catalogue photos:
 *   public/img/<name>.<ext>  ->  public/img/w/<name>-480.webp, <name>-960.webp
 * Usage (from frontend/):  php scripts/optimize-images.php
 * Needs PHP's GD extension with WebP support. Originals are left untouched.
 */
$src = __DIR__ . '/../public/img';
$out = $src . '/w';
@mkdir($out, 0775, true);
$widths = [480, 960];
$count = 0;
foreach (glob($src . '/*.{jpg,jpeg,png,webp}', GLOB_BRACE) as $file) {
    $base = pathinfo($file, PATHINFO_FILENAME);
    if (filesize($file) > 3_000_000) { continue; } // decorative backgrounds are not catalogue photos
    $info = getimagesize($file);
    if (!$info) { continue; }
    $img = match ($info[2]) {
        IMAGETYPE_JPEG => imagecreatefromjpeg($file),
        IMAGETYPE_PNG => imagecreatefrompng($file),
        IMAGETYPE_WEBP => imagecreatefromwebp($file),
        default => null,
    };
    if (!$img) { continue; }
    [$w, $h] = [imagesx($img), imagesy($img)];
    foreach ($widths as $tw) {
        $target = "$out/$base-$tw.webp";
        if (file_exists($target)) { continue; }
        $nw = min($tw, $w);
        $nh = (int) round($h * $nw / $w);
        $dst = imagecreatetruecolor($nw, $nh);
        imagecopyresampled($dst, $img, 0, 0, 0, 0, $nw, $nh, $w, $h);
        imagewebp($dst, $target, 78);
        imagedestroy($dst);
        $count++;
    }
    imagedestroy($img);
}
echo "Wrote $count images\n";
