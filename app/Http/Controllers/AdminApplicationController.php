<?php

namespace App\Http\Controllers;

use App\Enums\ApplicationStatus;
use App\Http\Requests\Admin\ApplicationStatusRequest;
use App\Models\Application;
use App\Support\ActivityLogger;
use App\Support\AdminAudit;
use App\Support\AdminData;
use App\Support\ApplicationData;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class AdminApplicationController extends Controller
{
    /**
     * Display the platform application monitor.
     */
    public function index(Request $request): Response
    {
        $filters = [
            'q' => trim((string) $request->input('q', '')),
            'stage' => (string) $request->input('stage', ''),
            'risk' => (string) $request->input('risk', ''),
        ];

        $query = Application::query()
            ->with(['student:id,name,email', 'scholarship:id,title,slug']);

        $status = ApplicationStatus::tryFrom($filters['stage']);

        if ($status !== null) {
            $query->where('status', $status);
        }

        if ($filters['q'] !== '') {
            $like = '%'.$filters['q'].'%';

            $query->where(function (Builder $query) use ($like): void {
                $query
                    ->whereHas('student', fn (Builder $student) => $student
                        ->where('name', 'like', $like)
                        ->orWhere('email', 'like', $like))
                    ->orWhereHas('scholarship', fn (Builder $scholarship) => $scholarship
                        ->where('title', 'like', $like));
            });
        }

        if ($filters['risk'] === 'needs_check') {
            $attentionWindow = CarbonImmutable::now()->addDays(14);

            $query->whereIn('status', [ApplicationStatus::Draft, ApplicationStatus::InReview])
                ->whereNotNull('deadline_at')
                ->where('deadline_at', '<=', $attentionWindow)
                ->where('progress', '<', 100);
        }

        $applications = $query
            ->latest('updated_at')
            ->paginate(10)
            ->withQueryString()
            ->through(fn (Application $application) => [
                'id' => $application->id,
                'learner' => $application->student->name,
                'learnerEmail' => $application->student->email,
                'scholarship' => $application->scholarship->title,
                'stage' => $application->status->value,
                'stageLabel' => $application->status->label(),
                'progress' => $application->progress,
                'risk' => $this->needsAttention($application) ? 'needs_check' : 'normal',
                'submittedAt' => ($application->submitted_at ?? $application->updated_at)?->toIso8601String(),
                'deadlineAt' => $application->deadline_at?->toIso8601String(),
                'initials' => AdminData::initials($application->student->name),
                'tone' => AdminData::accent($application->id),
            ]);

        $attentionWindow = CarbonImmutable::now()->addDays(14);

        return Inertia::render('admin-applications', [
            'applications' => $applications,
            'filters' => $filters,
            'stages' => [
                ['value' => '', 'label' => 'All applications'],
                ...collect(ApplicationStatus::cases())
                    ->map(fn (ApplicationStatus $status) => [
                        'value' => $status->value,
                        'label' => $status->label(),
                    ])
                    ->all(),
            ],
            'risks' => [
                ['value' => '', 'label' => 'Any signal'],
                ['value' => 'needs_check', 'label' => 'Needs a closer look'],
            ],
            'stats' => [
                'tracked' => Application::query()->count(),
                'submittedThisWeek' => Application::query()
                    ->where('submitted_at', '>=', now()->subWeek())
                    ->count(),
                'needsAttention' => Application::query()
                    ->whereIn('status', [ApplicationStatus::Draft, ApplicationStatus::InReview])
                    ->whereNotNull('deadline_at')
                    ->where('deadline_at', '<=', $attentionWindow)
                    ->where('progress', '<', 100)
                    ->count(),
            ],
        ]);
    }

    /**
     * Display a single application for administrative review.
     */
    public function show(Application $application): Response
    {
        Gate::authorize('view', $application);

        $application->loadMissing(['student', 'scholarship']);

        return Inertia::render('admin-application-detail', [
            'application' => [
                ...ApplicationData::detail($application),
                'risk' => $this->needsAttention($application) ? 'needs_check' : 'normal',
                'student' => [
                    'id' => $application->student->id,
                    'name' => $application->student->name,
                    'email' => $application->student->email,
                    'initials' => AdminData::initials($application->student->name),
                    'tone' => AdminData::accent($application->student->id),
                ],
                'scholarshipUrl' => '/scholarships/'.$application->scholarship->slug,
                'createdAt' => $application->created_at?->toIso8601String(),
                'updatedAt' => $application->updated_at?->toIso8601String(),
            ],
            'statuses' => ApplicationData::statusOptions(),
        ]);
    }

    /**
     * Update the application's status or deadline on behalf of an admin.
     */
    public function updateStatus(ApplicationStatusRequest $request, Application $application): RedirectResponse
    {
        Gate::authorize('update', $application);

        $admin = $request->user();
        $data = $request->validated();
        $newStatus = ApplicationStatus::from((string) $data['status']);
        $oldStatus = $application->status;
        $note = $data['note'] ?? null;

        DB::transaction(function () use ($application, $data, $newStatus, $oldStatus, $note, $admin): void {
            $application->status = $newStatus;

            if (array_key_exists('deadline_at', $data)) {
                $application->deadline_at = $data['deadline_at'];
            }

            if (in_array($newStatus, [ApplicationStatus::Submitted, ApplicationStatus::OfferReceived], true)) {
                $application->submitted_at ??= CarbonImmutable::now();
            }

            if ($newStatus === ApplicationStatus::OfferReceived) {
                $application->decision_at ??= CarbonImmutable::now();
            }

            if ($newStatus === ApplicationStatus::Draft) {
                $application->submitted_at = null;
                $application->decision_at = null;
            }

            if ($newStatus !== $oldStatus) {
                $application->statusHistories()->create([
                    'from_status' => $oldStatus,
                    'to_status' => $newStatus,
                    'changed_by' => $admin->id,
                    'note' => $note,
                ]);
            }

            $application->save();
            $application->recalculateProgress();

            ActivityLogger::log(
                $application->student,
                'application_status_changed',
                'An administrator updated your application',
                $application->scholarship->title,
                $application,
                ['from' => $oldStatus->value, 'to' => $newStatus->value],
            );
        });

        AdminAudit::record(
            $admin,
            'application.status_updated',
            __('Updated :student\'s application for :scholarship to :status.', [
                'student' => $application->student->name,
                'scholarship' => $application->scholarship->title,
                'status' => $newStatus->label(),
            ]),
            $application,
            ['from' => $oldStatus->value, 'to' => $newStatus->value, 'note' => $note],
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Application updated.')]);

        return back();
    }

    /**
     * Determine whether an application needs an admin look.
     */
    private function needsAttention(Application $application): bool
    {
        if (! $application->status->isActive() || $application->progress >= 100) {
            return false;
        }

        return $application->deadline_at !== null
            && $application->deadline_at->lessThanOrEqualTo(CarbonImmutable::now()->addDays(14));
    }
}
