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
        Schema::table('users', function (Blueprint $table): void {
            $table->json('muted_emails')->nullable();
        });

        Schema::table('applications', function (Blueprint $table): void {
            $table->date('reminded_deadline')->nullable();
            $table->unsignedTinyInteger('reminded_days')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('applications', function (Blueprint $table): void {
            $table->dropColumn(['reminded_deadline', 'reminded_days']);
        });

        Schema::table('users', function (Blueprint $table): void {
            $table->dropColumn('muted_emails');
        });
    }
};
