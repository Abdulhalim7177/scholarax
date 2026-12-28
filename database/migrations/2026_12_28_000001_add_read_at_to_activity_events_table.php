<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('activity_events', function (Blueprint $table): void {
            $table->timestamp('read_at')->nullable()->after('metadata');
            $table->index(['user_id', 'read_at']);
        });

        // Existing history predates read tracking, so it should not appear as new.
        DB::table('activity_events')->update(['read_at' => now()]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('activity_events', function (Blueprint $table): void {
            $table->dropIndex(['user_id', 'read_at']);
            $table->dropColumn('read_at');
        });
    }
};
