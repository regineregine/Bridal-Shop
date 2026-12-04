<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Promise atelier redesign: additive, non-destructive schema changes.
 * Only adds nullable/defaulted columns and new tables; never drops or rewrites existing data.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->string('silhouette')->nullable()->after('material');
            $table->string('neckline')->nullable()->after('silhouette');
            $table->string('fabric')->nullable()->after('neckline');
            $table->string('style')->nullable()->after('fabric');
            $table->string('coverage')->nullable()->after('style');
            $table->json('sizes')->nullable()->after('coverage');
            $table->json('gallery')->nullable()->after('image');
            $table->boolean('is_active')->default(true)->after('stock');
            $table->index('category');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->string('role')->default('customer')->after('email');
            $table->date('wedding_date')->nullable();
            $table->string('wedding_venue')->nullable();
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->string('order_number')->nullable()->unique()->after('id');
            $table->decimal('subtotal', 10, 2)->nullable()->after('status');
            $table->decimal('shipping_fee', 10, 2)->default(0)->after('subtotal');
            $table->string('payment_method')->nullable()->after('payment_status');
            $table->text('notes')->nullable();
            $table->string('idempotency_key', 80)->nullable();
            $table->unique(['user_id', 'idempotency_key']);
        });

        Schema::table('order_items', function (Blueprint $table) {
            $table->string('product_name')->nullable()->after('product_id');
        });

        Schema::table('reservations', function (Blueprint $table) {
            $table->unsignedBigInteger('bridal_look_id')->nullable()->after('user_id');
            $table->text('admin_notes')->nullable();
            $table->index(['appointment_date', 'appointment_time']);
        });

        Schema::create('reservation_products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('reservation_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->unique(['reservation_id', 'product_id']);
        });

        Schema::create('favorites', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->timestamps();
            $table->unique(['user_id', 'product_id']);
        });

        Schema::create('bridal_looks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('bridal_look_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('bridal_look_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->timestamps();
            $table->unique(['bridal_look_id', 'product_id']);
        });

        Schema::create('style_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->json('answers');
            $table->timestamps();
        });

        Schema::create('journey_milestones', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('key');
            $table->timestamp('completed_at');
            $table->timestamps();
            $table->unique(['user_id', 'key']);
        });

        Schema::create('contact_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('name');
            $table->string('email');
            $table->string('subject')->nullable();
            $table->text('message');
            $table->string('status')->default('new'); // new, read, replied
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('contact_messages');
        Schema::dropIfExists('journey_milestones');
        Schema::dropIfExists('style_profiles');
        Schema::dropIfExists('bridal_look_items');
        Schema::dropIfExists('bridal_looks');
        Schema::dropIfExists('favorites');
        Schema::dropIfExists('reservation_products');

        Schema::table('reservations', function (Blueprint $table) {
            $table->dropIndex(['appointment_date', 'appointment_time']);
            $table->dropColumn(['bridal_look_id', 'admin_notes']);
        });
        Schema::table('order_items', function (Blueprint $table) {
            $table->dropColumn('product_name');
        });
        Schema::table('orders', function (Blueprint $table) {
            $table->dropUnique(['user_id', 'idempotency_key']);
            $table->dropUnique(['order_number']);
            $table->dropColumn(['order_number', 'subtotal', 'shipping_fee', 'payment_method', 'notes', 'idempotency_key']);
        });
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['role', 'wedding_date', 'wedding_venue']);
        });
        Schema::table('products', function (Blueprint $table) {
            $table->dropIndex(['category']);
            $table->dropColumn(['silhouette', 'neckline', 'fabric', 'style', 'coverage', 'sizes', 'gallery', 'is_active']);
        });
    }
};
