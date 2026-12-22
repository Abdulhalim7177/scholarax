<?php

namespace App\Http\Controllers;

use App\Models\AdminAuditLog;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminActivityController extends Controller
{
    /**
     * Display the administrative audit trail.
     */
    public function index(Request $request): Response
    {
        $filters = [
            'q' => trim((string) $request->input('q', '')),
            'action' => (string) $request->input('action', ''),
            'admin' => (string) $request->input('admin', ''),
        ];

        $query = AdminAuditLog::query()->with('admin:id,name');

        if ($filters['action'] !== '') {
            $query->where('action', $filters['action']);
        }

        if ($filters['admin'] !== '' && ctype_digit($filters['admin'])) {
            $query->where('admin_id', (int) $filters['admin']);
        }

        if ($filters['q'] !== '') {
            $like = '%'.$filters['q'].'%';

            $query->where(function (Builder $query) use ($like): void {
                $query
                    ->where('description', 'like', $like)
                    ->orWhere('action', 'like', $like)
                    ->orWhereHas('admin', fn (Builder $admin) => $admin->where('name', 'like', $like));
            });
        }

        $logs = $query
            ->latest()
            ->paginate(20)
            ->withQueryString()
            ->through(fn (AdminAuditLog $log) => [
                'id' => $log->id,
                'action' => $log->action,
                'description' => $log->description,
                'admin' => optional($log->admin)->name ?? 'System',
                'subjectType' => $log->subject_type === null
                    ? null
                    : class_basename((string) $log->subject_type),
                'subjectId' => $log->subject_id,
                'metadata' => $log->metadata,
                'createdAt' => $log->created_at?->toIso8601String(),
            ]);

        $admins = AdminAuditLog::query()
            ->with('admin:id,name')
            ->whereNotNull('admin_id')
            ->get()
            ->pluck('admin.name', 'admin_id')
            ->filter()
            ->map(fn (string $name, int $id) => ['value' => (string) $id, 'label' => $name])
            ->values();

        return Inertia::render('admin-activity', [
            'logs' => $logs,
            'filters' => $filters,
            'actions' => AdminAuditLog::query()
                ->select('action')
                ->distinct()
                ->orderBy('action')
                ->pluck('action')
                ->map(fn (string $action) => ['value' => $action, 'label' => $this->actionLabel($action)])
                ->values(),
            'admins' => $admins,
            'stats' => [
                'total' => AdminAuditLog::query()->count(),
                'today' => AdminAuditLog::query()
                    ->where('created_at', '>=', CarbonImmutable::now()->startOfDay())
                    ->count(),
                'admins' => AdminAuditLog::query()->whereNotNull('admin_id')->distinct('admin_id')->count('admin_id'),
            ],
        ]);
    }

    /**
     * Turn a dotted audit action into a human label.
     */
    private function actionLabel(string $action): string
    {
        return ucfirst(str_replace(['.', '_'], [' · ', ' '], $action));
    }
}
