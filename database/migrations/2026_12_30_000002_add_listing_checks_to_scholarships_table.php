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
        Schema::table('scholarships', function (Blueprint $table): void {
            $table->timestamp('checked_at')->nullable();
            $table->timestamp('link_checked_at')->nullable();
            $table->unsignedTinyInteger('link_failures')->default(0);
            $table->string('link_problem')->nullable();
            $table->index(['status', 'checked_at']);
        });

        // Approval was the last time someone confirmed the details.
        DB::table('scholarships')->update(['checked_at' => DB::raw('verified_at')]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('scholarships', function (Blueprint $table): void {
            $table->dropIndex(['status', 'checked_at']);
            $table->dropColumn(['checked_at', 'link_checked_at', 'link_failures', 'link_problem']);
        });
    }
};
