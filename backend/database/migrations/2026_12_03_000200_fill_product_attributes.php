<?php

use Database\Seeders\ProductAttributeSeeder;
use Illuminate\Database\Migrations\Migration;

/**
 * Data migration: fills gown attributes for products that already exist (only null columns).
 * On a fresh database this does nothing; DatabaseSeeder calls the same seeder after seeding products.
 */
return new class extends Migration
{
    public function up(): void
    {
        (new ProductAttributeSeeder())->run();
    }

    public function down(): void
    {
        // Attribute columns are dropped by the schema migration's down(); nothing to undo here.
    }
};
