<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Uploaded photos (admin product photos, customer profile photos) when UPLOAD_DISK=database.
 * Serverless hosts have no lasting disk, so the bytes live in the database instead.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stored_images', function (Blueprint $table) {
            $table->id();
            $table->string('path')->unique();
            $table->string('mime', 50);
            $table->unsignedInteger('size');
            $table->binary('data');
            $table->timestamps();
        });

        // BLOB holds 64 KB on MySQL; MEDIUMBLOB holds 16 MB (uploads are capped at 4 MB).
        if (in_array(DB::getDriverName(), ['mysql', 'mariadb'], true)) {
            DB::statement('ALTER TABLE stored_images MODIFY data MEDIUMBLOB NOT NULL');
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('stored_images');
    }
};
