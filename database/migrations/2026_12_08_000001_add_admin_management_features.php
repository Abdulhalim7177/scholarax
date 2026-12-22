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
            $table->string('status')->default('active')->after('role')->index();
            $table->timestamp('suspended_at')->nullable()->after('status');
            $table->text('suspension_reason')->nullable()->after('suspended_at');
        });

        Schema::table('mentor_profiles', function (Blueprint $table): void {
            $table->text('verification_note')->nullable()->after('verified_at');
        });

        Schema::table('content_reports', function (Blueprint $table): void {
            $table->string('resolution_action')->nullable()->after('resolution_note');
        });

        Schema::create('admin_audit_logs', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('admin_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('action');
            $table->string('subject_type')->nullable();
            $table->unsignedBigInteger('subject_id')->nullable();
            $table->text('description');
            $table->json('metadata')->nullable();
            $table->timestamps();

            $table->index(['admin_id', 'created_at']);
            $table->index(['action', 'created_at']);
            $table->index(['subject_type', 'subject_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('admin_audit_logs');

        Schema::table('content_reports', function (Blueprint $table): void {
            $table->dropColumn('resolution_action');
        });

        Schema::table('mentor_profiles', function (Blueprint $table): void {
            $table->dropColumn('verification_note');
        });

        Schema::table('users', function (Blueprint $table): void {
            $table->dropIndex(['status']);
            $table->dropColumn(['status', 'suspended_at', 'suspension_reason']);
        });
    }
};
