<?php

namespace App\Services;

use App\Models\Product;
use Illuminate\Support\Collection;

/**
 * Transparent, rule-based gown matching for "Find My Dream Gown".
 * Each rule adds points and a plain-language reason; nothing is learned or guessed.
 */
class RecommendationService
{
    public const BUDGETS = [
        'under_50k' => [0, 50000],
        '50k_80k' => [50000, 80000],
        '80k_100k' => [80000, 100000],
        'over_100k' => [100000, null],
        'no_limit' => [0, null],
    ];

    /** Theme => the bridal style it most often pairs with. */
    public const THEME_STYLES = [
        'fairytale' => ['royal'],
        'garden' => ['romantic', 'bohemian'],
        'modern' => ['minimalist'],
        'vintage' => ['classic'],
        'tropical' => ['bohemian'],
    ];

    /** Venue => styles that suit it. */
    public const VENUE_STYLES = [
        'church' => ['classic', 'royal'],
        'ballroom' => ['royal', 'classic'],
        'garden' => ['romantic', 'bohemian'],
        'beach' => ['bohemian', 'minimalist'],
        'civil' => ['minimalist', 'classic'],
        'destination' => ['bohemian', 'romantic'],
    ];

    public const VENUE_LABELS = [
        'church' => 'church', 'ballroom' => 'ballroom', 'garden' => 'garden',
        'beach' => 'beach', 'civil' => 'civil', 'destination' => 'destination',
    ];

    public function recommend(array $answers, int $limit = 6): array
    {
        $gowns = Product::active()->where('category', 'dresses')->where('stock', '>', 0)->get();

        [$min, $max] = self::BUDGETS[$answers['budget'] ?? 'no_limit'] ?? [0, null];

        $scored = $gowns->map(fn (Product $p) => $this->score($p, $answers, $min, $max));

        $matches = $scored
            ->filter(fn ($r) => $r['within_budget'] && $r['score'] >= 3)
            ->sortByDesc('score')->values()->take($limit);

        $alternatives = collect();
        if ($matches->count() < 3) {
            $alternatives = $scored
                ->reject(fn ($r) => $matches->contains(fn ($m) => $m['product']->id === $r['product']->id))
                ->filter(fn ($r) => $r['score'] > 0 || ! $r['within_budget'])
                ->sortByDesc('score')->values()->take(3);
        }

        return [
            'matches' => $this->present($matches),
            'alternatives' => $this->present($alternatives),
            'considered' => $gowns->count(),
        ];
    }

    private function score(Product $p, array $a, float $min, ?float $max): array
    {
        $score = 0;
        $reasons = [];
        $price = (float) $p->price;

        if (! empty($a['personal_style']) && $p->style === $a['personal_style']) {
            $score += 4;
            $reasons[] = 'Matches your '.$a['personal_style'].' style';
        }
        if (! empty($a['theme']) && in_array($p->style, self::THEME_STYLES[$a['theme']] ?? [], true)) {
            $score += 2;
            $reasons[] = 'Suits a '.$a['theme'].' wedding theme';
        }
        if (! empty($a['venue']) && in_array($p->style, self::VENUE_STYLES[$a['venue']] ?? [], true)) {
            $score += 1;
            $reasons[] = 'Works well for a '.(self::VENUE_LABELS[$a['venue']] ?? $a['venue']).' ceremony';
        }
        if (! empty($a['silhouette']) && $a['silhouette'] !== 'any' && $p->silhouette === $a['silhouette']) {
            $score += 3;
            $reasons[] = $p->silhouette.' silhouette, as you chose';
        }
        if (! empty($a['neckline']) && $a['neckline'] !== 'any' && $p->neckline === $a['neckline']) {
            $score += 2;
            $reasons[] = $p->neckline.' neckline';
        }
        if (! empty($a['fabrics']) && $p->fabric && in_array($p->fabric, (array) $a['fabrics'], true)) {
            $score += 2;
            $reasons[] = 'Made in '.strtolower($p->fabric).', one of your fabric picks';
        }
        if (! empty($a['coverage']) && $a['coverage'] !== 'any' && $p->coverage === $a['coverage']) {
            $score += 2;
            $reasons[] = ucfirst($p->coverage).' coverage';
        }

        $withinBudget = $price >= $min && ($max === null || $price <= $max);
        if (! empty($a['budget']) && $a['budget'] !== 'no_limit') {
            $reasons[] = $withinBudget ? 'Within your budget' : 'Outside your budget';
        }

        return ['product' => $p, 'score' => $score, 'reasons' => $reasons, 'within_budget' => $withinBudget];
    }

    private function present(Collection $rows): array
    {
        return $rows->map(fn ($r) => [
            'product' => $r['product'],
            'score' => $r['score'],
            'reasons' => $r['reasons'],
            'within_budget' => $r['within_budget'],
        ])->values()->all();
    }
}
