<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->index('created_at');
        });

        Schema::table('scholarships', function (Blueprint $table) {
            $table->index('created_at');
        });

        Schema::table('applications', function (Blueprint $table) {
            $table->index('created_at');
            $table->index('submitted_at');
        });

        Schema::table('activity_events', function (Blueprint $table) {
            $table->index('created_at');
        });

        Schema::table('mentor_reviews', function (Blueprint $table) {
            $table->index('is_published');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('mentor_reviews', function (Blueprint $table) {
            $table->dropIndex(['is_published']);
        });

        Schema::table('activity_events', function (Blueprint $table) {
            $table->dropIndex(['created_at']);
        });

        Schema::table('applications', function (Blueprint $table) {
            $table->dropIndex(['created_at']);
            $table->dropIndex(['submitted_at']);
        });

        Schema::table('scholarships', function (Blueprint $table) {
            $table->dropIndex(['created_at']);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['created_at']);
        });
    }
};
