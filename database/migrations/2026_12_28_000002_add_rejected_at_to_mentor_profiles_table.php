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
        Schema::table('mentor_profiles', function (Blueprint $table): void {
            $table->timestamp('rejected_at')->nullable()->after('verified_at');
        });

        DB::table('mentor_profiles')
            ->where('verification_status', 'rejected')
            ->update(['rejected_at' => now()]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('mentor_profiles', function (Blueprint $table): void {
            $table->dropColumn('rejected_at');
        });
    }
};
