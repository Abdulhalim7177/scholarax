<?php

namespace App\Support;

use App\Models\AdminAuditLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;

final class AdminAudit
{
    /**
     * Record an administrative action for accountability.
     *
     * @param  array<string, mixed>  $metadata
     */
    public static function record(
        ?User $admin,
        string $action,
        string $description,
        ?Model $subject = null,
        array $metadata = [],
    ): AdminAuditLog {
        return AdminAuditLog::query()->create([
            'admin_id' => $admin?->id,
            'action' => $action,
            'subject_type' => $subject?->getMorphClass(),
            'subject_id' => $subject?->getKey(),
            'description' => $description,
            'metadata' => $metadata === [] ? null : $metadata,
        ]);
    }
}
