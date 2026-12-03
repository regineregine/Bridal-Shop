<?php

namespace App\Services;

use App\Models\Product;

/**
 * "Complete the Look": coordinates veils, accessories and robes with a gown using its
 * style tag and shared materials/motifs named in both descriptions.
 */
class LookService
{
    public const MOTIFS = ['pearl', 'lace', 'crystal', 'floral', 'flower', 'feather', 'gold', 'silver', 'satin', 'tulle', 'sequin', 'rose', 'leaf', 'vine', 'beaded'];

    public function completeTheLook(Product $gown, int $perCategory = 2): array
    {
        $gownText = strtolower($gown->description.' '.$gown->material);
        $gownMotifs = array_values(array_filter(self::MOTIFS, fn ($m) => str_contains($gownText, $m)));

        $pieces = Product::active()
            ->whereIn('category', ['veils', 'accessories', 'robes'])
            ->where('stock', '>', 0)
            ->where('id', '!=', $gown->id)
            ->get();

        $groups = [];
        foreach (['veils', 'accessories', 'robes'] as $category) {
            $groups[$category] = $pieces->where('category', $category)
                ->map(function (Product $p) use ($gown, $gownMotifs) {
                    $score = 0;
                    $reasons = [];
                    if ($gown->style && $p->style === $gown->style) {
                        $score += 3;
                        $reasons[] = 'Same '.$gown->style.' style';
                    }
                    $text = strtolower($p->description.' '.$p->material);
                    $shared = array_values(array_filter($gownMotifs, fn ($m) => str_contains($text, $m)));
                    if ($shared) {
                        $score += count($shared);
                        $reasons[] = 'Shares '.implode(', ', array_slice($shared, 0, 3)).' details';
                    }

                    return ['product' => $p, 'score' => $score, 'reasons' => $reasons];
                })
                ->filter(fn ($r) => $r['score'] > 0)
                ->sortByDesc('score')->take($perCategory)->values()->all();
        }

        return $groups;
    }
}
