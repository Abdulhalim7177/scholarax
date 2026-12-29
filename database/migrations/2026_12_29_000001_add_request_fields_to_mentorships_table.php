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
        Schema::table('mentorships', function (Blueprint $table): void {
            $table->timestamp('requested_at')->nullable()->after('status');
            $table->text('decline_reason')->nullable()->after('goals');
        });

        // Every earlier mentorship began at once; a missing start date now means "never accepted".
        DB::table('mentorships')->update(['requested_at' => DB::raw('created_at')]);
        DB::table('mentorships')->whereNull('started_at')->update(['started_at' => DB::raw('created_at')]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('mentorships', function (Blueprint $table): void {
            $table->dropColumn(['requested_at', 'decline_reason']);
        });
    }
};
