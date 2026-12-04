<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Fills the structured gown attributes (silhouette, neckline, fabric, style, coverage, sizes)
 * for the catalogue that already exists.
 *
 * Every value below was read from that product's own description and material text in
 * ProductSeeder; nothing is invented. Where a description does not state an attribute,
 * the value is null and the product simply doesn't appear under that filter.
 *
 * Coverage is derived by one transparent rule from the described sleeves/neckline:
 *   long sleeves or high neck          -> "full"
 *   off-shoulder / cold-shoulder sleeves -> "moderate"
 *   strapless or spaghetti straps      -> "minimal"
 *
 * Idempotent and non-destructive: it only fills columns that are still null, matched by
 * product name, so values an admin has edited are never overwritten.
 */
class ProductAttributeSeeder extends Seeder
{
    public const GOWN_SIZES = ['2', '4', '6', '8', '10', '12', '14', '16'];

    public const ONE_SIZE = ['One Size'];

    /** name => [silhouette, neckline, fabric, style, coverage] */
    public const GOWNS = [
        'Mariposa Corset Gown' => ['Ball Gown', null, 'Satin', 'minimalist', null],
        'Enchanted Flora Gown' => ['Ball Gown', 'Off-Shoulder', 'Satin', 'romantic', 'moderate'],
        'Modern Muse Asymmetrical Gown' => [null, 'Off-Shoulder', 'Satin', 'minimalist', 'moderate'],
        'Celestia Royal Ballgown' => ['Ball Gown', 'V-Neck', 'Satin', 'royal', 'full'],
        'Anastasia Gem Gown' => ['Ball Gown', 'Off-Shoulder', 'Tulle', 'royal', 'moderate'],
        'Seraphina Glitter Gown' => ['Ball Gown', 'Sweetheart', 'Tulle', 'royal', null],
        'Pearl Labyrinth Gown' => ['Ball Gown', 'High Neck', 'Tulle', 'royal', 'full'],
        'Victorian Luxe Gown' => [null, 'High Neck', 'Lace', 'classic', 'full'],
        'Cathedral Empress Gown' => ['Ball Gown', 'High Neck', 'Lace', 'royal', 'full'],
        'Julianna Tiered Gown' => [null, 'Sweetheart', 'Tulle', 'romantic', null],
        '"Garden Muse" Draped Gown' => ['Flowing', 'Sweetheart', 'Chiffon', 'bohemian', 'moderate'],
        '"Secret Garden" Backless Gown' => ['A-Line', 'Off-Shoulder', 'Tulle', 'romantic', 'moderate'],
        '"Sculptured Bow" Satin Gown' => [null, null, 'Satin', 'minimalist', null],
        '"Timeless Grace" Lace Ballgown' => ['Ball Gown', 'Off-Shoulder', 'Lace', 'classic', 'full'],
        'Classic Wedding Dress' => ['Mermaid', 'Off-Shoulder', 'Lace', 'royal', 'full'],
        '"Victorian Elegance" High-Neck Gown' => ['Mermaid', 'High Neck', 'Lace', 'classic', 'full'],
        '"Sleek Avant-Garde" Satin Gown' => [null, 'Sweetheart', 'Satin', 'minimalist', 'minimal'],
        '""Romantic Whisper" Bustier Gown' => ['Flowing', 'Off-Shoulder', 'Lace', 'romantic', 'full'],
        '"Boho Summer" Cold-Shoulder Gown' => ['Flowing', 'V-Neck', 'Lace', 'bohemian', 'minimal'],
    ];

    /** Style tags for veils, accessories and robes, read from their descriptions. */
    public const PIECE_STYLES = [
        'Pearlescent Whisper' => 'classic',
        'Royal Cathedra' => 'royal',
        'Starlight' => 'royal',
        'Celestial' => 'royal',
        'Botanical Drift' => 'bohemian',
        'Grand Scallop' => 'royal',
        'Seville' => 'classic',
        'Duchessr' => 'classic',
        'Cloud Nine' => 'romantic',
        'Wildflower' => 'bohemian',
        '"Pearl Luxe" Bridal Flat Lay' => 'classic',
        '"Heirloom Blush" Jewel Bouquet' => 'romantic',
        '"Cascading Brilliance" Drop Earrings' => 'royal',
        '"Midnight Gala" Marquise Suite' => 'classic',
        '"Maharani" Emerald & Polki Set' => 'royal',
        '"Frostfall" Crystal Choker' => 'royal',
        '"Golden Rose" Heritage Choker' => 'royal',
        '"Autumn Glow" Botanical Headpiece' => 'bohemian',
        '"Silver Laurel" Half-Halo' => 'classic',
        '"Ethereal Breath" Hair Vine' => 'romantic',
        'Celestial Lace Bride' => 'romantic',
        'Swan Lake Boudoir Set' => 'romantic',
        'Grand Rosette Couture' => 'royal',
        'Enchanted Garden Train' => 'romantic',
        'Old Hollywood Glamour' => 'classic',
        'Classic Opulence' => 'classic',
        'Vintage Vogue Sheer ' => 'classic',
        'Modern Minimalist' => 'minimalist',
        'Midnight Chic Ensemble' => 'romantic',
        'Drama Sleeve Mini' => 'minimalist',
    ];

    public function run(): void
    {
        $products = DB::table('products')->get(['id', 'name', 'category', 'silhouette', 'neckline', 'fabric', 'style', 'coverage', 'sizes']);

        foreach ($products as $product) {
            $updates = [];

            if (isset(self::GOWNS[$product->name])) {
                [$silhouette, $neckline, $fabric, $style, $coverage] = self::GOWNS[$product->name];
                foreach (compact('silhouette', 'neckline', 'fabric', 'style', 'coverage') as $column => $value) {
                    if ($product->{$column} === null && $value !== null) {
                        $updates[$column] = $value;
                    }
                }
            } elseif (isset(self::PIECE_STYLES[$product->name]) && $product->style === null) {
                $updates['style'] = self::PIECE_STYLES[$product->name];
            }

            if ($product->sizes === null) {
                // The original storefront offered sizes 2-16 for dresses and robes and no size for other pieces.
                $updates['sizes'] = json_encode(in_array($product->category, ['dresses', 'robes'], true) ? self::GOWN_SIZES : self::ONE_SIZE);
            }

            if ($updates) {
                DB::table('products')->where('id', $product->id)->update($updates);
            }
        }
    }
}
