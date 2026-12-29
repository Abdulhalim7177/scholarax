<?php

namespace App\Http\Controllers;

use App\Enums\ModerationAction;
use App\Enums\ReportStatus;
use App\Enums\ScholarshipStatus;
use App\Enums\UserStatus;
use App\Enums\VerificationStatus;
use App\Http\Requests\Admin\ModerationResolutionRequest;
use App\Models\ContentReport;
use App\Models\MentorMessage;
use App\Models\MentorProfile;
use App\Models\MentorReview;
use App\Models\Scholarship;
use App\Models\User;
use App\Support\ActivityLogger;
use App\Support\AdminAudit;
use App\Support\PlatformSettings;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class AdminModerationController extends Controller
{
    /**
     * Display the moderation queue.
     */
    public function index(Request $request): Response
    {
        $filters = [
            'q' => trim((string) $request->input('q', '')),
            'status' => (string) $request->input('status', ReportStatus::Open->value),
        ];

        $query = ContentReport::query()->with(['reporter', 'resolver', 'reportable']);

        $status = ReportStatus::tryFrom($filters['status']);

        if ($status !== null) {
            $query->where('status', $status);
        }

        if ($filters['q'] !== '') {
            $like = '%'.$filters['q'].'%';

            $query->where(function (Builder $query) use ($like): void {
                $query
                    ->where('details', 'like', $like)
                    ->orWhere('reason', 'like', $like)
                    ->orWhereHas('reporter', fn (Builder $reporter) => $reporter
                        ->where('name', 'like', $like)
                        ->orWhere('email', 'like', $like));
            });
        }

        $reports = $query
            ->latest()
            ->paginate(10)
            ->withQueryString()
            ->through(fn (ContentReport $report) => $this->reportRow($report));

        return Inertia::render('admin-moderation', [
            'reports' => $reports,
            'filters' => $filters,
            'statuses' => [
                ['value' => ReportStatus::Open->value, 'label' => 'Open'],
                ['value' => ReportStatus::Resolved->value, 'label' => 'Resolved'],
                ['value' => ReportStatus::Dismissed->value, 'label' => 'Dismissed'],
            ],
            'actions' => collect(ModerationAction::cases())
                ->map(fn (ModerationAction $action) => [
                    'value' => $action->value,
                    'label' => $action->label(),
                ])
                ->values()
                ->all(),
            'stats' => [
                'open' => ContentReport::query()->where('status', ReportStatus::Open)->count(),
                'resolvedThisWeek' => ContentReport::query()
                    ->where('status', ReportStatus::Resolved)
                    ->where('resolved_at', '>=', now()->subWeek())
                    ->count(),
                'dismissed' => ContentReport::query()->where('status', ReportStatus::Dismissed)->count(),
            ],
        ]);
    }

    /**
     * Resolve a reported content item.
     */
    public function resolve(ModerationResolutionRequest $request, ContentReport $contentReport): RedirectResponse
    {
        Gate::authorize('resolve', $contentReport);

        $admin = $request->user();
        $action = ModerationAction::tryFrom((string) ($request->validated('action') ?? ''))
            ?? ModerationAction::None;

        DB::transaction(function () use ($request, $contentReport, $action, $admin): void {
            $contentReport->forceFill([
                'status' => ReportStatus::Resolved,
                'resolved_by' => $admin->id,
                'resolved_at' => now(),
                'resolution_note' => $request->validated('resolution_note'),
                'resolution_action' => $action,
            ])->save();

            $this->applyAction($contentReport, $action);
        });

        $this->logDecision($contentReport, 'Your report was reviewed', 'The reported content was actioned.');

        AdminAudit::record(
            $admin,
            'moderation.resolved',
            __('Resolved a report against :target.', ['target' => $this->targetName($contentReport)]),
            $contentReport,
            ['action' => $action->value],
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Report resolved.')]);

        return back();
    }

    /**
     * Dismiss a reported content item.
     */
    public function dismiss(Request $request, ContentReport $contentReport): RedirectResponse
    {
        Gate::authorize('resolve', $contentReport);

        $contentReport->forceFill([
            'status' => ReportStatus::Dismissed,
            'resolved_by' => $request->user()->id,
            'resolved_at' => now(),
            'resolution_action' => ModerationAction::None,
        ])->save();

        $this->logDecision($contentReport, 'Your report was closed', 'No action was needed this time.');

        AdminAudit::record(
            $request->user(),
            'moderation.dismissed',
            __('Dismissed a report against :target.', ['target' => $this->targetName($contentReport)]),
            $contentReport,
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Report dismissed.')]);

        return back();
    }

    /**
     * Reopen a resolved or dismissed report.
     */
    public function reopen(Request $request, ContentReport $contentReport): RedirectResponse
    {
        Gate::authorize('reopen', $contentReport);

        $contentReport->forceFill([
            'status' => ReportStatus::Open,
            'resolved_by' => null,
            'resolved_at' => null,
            'resolution_note' => null,
            'resolution_action' => null,
        ])->save();

        AdminAudit::record(
            $request->user(),
            'moderation.reopened',
            __('Reopened a report against :target.', ['target' => $this->targetName($contentReport)]),
            $contentReport,
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Report reopened.')]);

        return back();
    }

    /**
     * Apply the selected moderation action to the reported record.
     */
    private function applyAction(ContentReport $report, ModerationAction $action): void
    {
        if ($action === ModerationAction::None) {
            return;
        }

        $target = $report->reportable;

        if (! $target instanceof Model) {
            return;
        }

        if ($action === ModerationAction::SuspendAuthor) {
            $this->suspendAuthor($this->authorOf($target), $report);

            return;
        }

        if ($action === ModerationAction::UnpublishContent) {
            $this->unpublish($target, $report);

            return;
        }

        $this->deleteContent($target, $report);
    }

    /**
     * Hide a reported record from the public platform.
     */
    private function unpublish(Model $target, ContentReport $report): void
    {
        if ($target instanceof Scholarship) {
            $target->forceFill([
                'status' => ScholarshipStatus::Archived,
                'published_at' => null,
                'is_featured' => false,
            ])->save();
        }

        if ($target instanceof MentorProfile) {
            $target->forceFill([
                'verification_status' => VerificationStatus::Rejected,
                'verified_at' => null,
                'rejected_at' => CarbonImmutable::now(),
                'verification_note' => 'Hidden after a moderation review.',
                'is_featured' => false,
            ])->save();
        }

        if ($target instanceof MentorReview) {
            $target->forceFill(['is_published' => false])->save();
            $target->mentorProfile->refreshStats();
        }

        $author = $this->authorOf($target);

        if ($author instanceof User) {
            ActivityLogger::log(
                $author,
                'content_unpublished',
                'One of your contributions was unpublished',
                $report->reason->label(),
                $target,
            );
        }
    }

    /**
     * Delete a reported record where removal is safe.
     */
    private function deleteContent(Model $target, ContentReport $report): void
    {
        if ($target instanceof MentorMessage) {
            $target->delete();

            return;
        }

        if ($target instanceof MentorReview) {
            // The emptied row stays, because a student who could rate again
            // from scratch would put the removed review straight back.
            $target->forceFill(['is_published' => false, 'comment' => null])->save();
            $target->mentorProfile->refreshStats();

            return;
        }

        if ($target instanceof Scholarship) {
            $target->delete();

            return;
        }

        // Mentor profiles are kept for account history; hide them instead.
        if ($target instanceof MentorProfile) {
            $this->unpublish($target, $report);
        }
    }

    /**
     * Suspend the author of reported content.
     */
    private function suspendAuthor(?User $author, ContentReport $report): void
    {
        if (! $author instanceof User || $author->role->value === 'admin') {
            return;
        }

        $author->forceFill([
            'status' => UserStatus::Suspended,
            'suspended_at' => CarbonImmutable::now(),
            'suspension_reason' => 'Suspended after a moderation review: '.$report->reason->label(),
        ])->save();

        ActivityLogger::log(
            $author,
            'account_suspended',
            'Your account was suspended',
            'A moderator reviewed reported content on your account.',
            $author,
        );
    }

    /**
     * Get the user responsible for a reported record.
     */
    private function authorOf(Model $target): ?User
    {
        return match (true) {
            $target instanceof MentorProfile => $target->user,
            $target instanceof MentorMessage => $target->sender,
            $target instanceof MentorReview => $target->student,
            $target instanceof Scholarship => $target->creator,
            default => null,
        };
    }

    /**
     * Build a single moderation row.
     *
     * @return array<string, mixed>
     */
    private function reportRow(ContentReport $report): array
    {
        $target = $report->reportable;

        [$targetType, $targetLabel, $targetUrl] = match (true) {
            $target instanceof MentorProfile => [
                'Mentor profile',
                $target->user->name,
                route('mentors.show', $target),
            ],
            $target instanceof Scholarship => [
                'Scholarship',
                $target->title,
                route('admin-scholarships.edit', $target),
            ],
            $target instanceof MentorMessage => [
                'Message',
                Str::limit($target->body, 60),
                null,
            ],
            $target instanceof MentorReview => [
                'Mentor review',
                Str::limit($target->comment ?? $target->rating.' out of 5', 60),
                route('mentors.show', $target->mentor_profile_id),
            ],
            default => [
                $target === null ? 'Deleted content' : class_basename($target),
                $target === null ? 'The reported record no longer exists' : 'Reported record',
                null,
            ],
        };

        return [
            'id' => $report->id,
            'targetType' => $targetType,
            'targetLabel' => $targetLabel,
            'targetUrl' => $targetUrl,
            'reason' => $report->reason->value,
            'reasonLabel' => $report->reason->label(),
            'details' => $report->details,
            'reporter' => $report->reporter instanceof User ? $report->reporter->name : 'Deleted user',
            'status' => $report->status->value,
            'statusLabel' => $report->status->label(),
            'resolutionNote' => $report->resolution_note,
            'resolutionAction' => $report->resolution_action?->value,
            'resolutionActionLabel' => $report->resolution_action?->label(),
            'resolvedAt' => $report->resolved_at?->toIso8601String(),
            'createdAt' => $report->created_at?->toIso8601String(),
        ];
    }

    /**
     * Notify the reporter about the moderation decision.
     */
    private function logDecision(ContentReport $report, string $title, string $body): void
    {
        if (! PlatformSettings::enabled('report_notifications')) {
            return;
        }

        $reporter = $report->reporter;

        if ($reporter === null) {
            return;
        }

        ActivityLogger::log(
            $reporter,
            'moderation_decision',
            $title,
            $body,
            $report,
        );
    }

    /**
     * Get a short display name for the reported record.
     */
    private function targetName(ContentReport $report): string
    {
        $target = $report->reportable;

        return match (true) {
            $target instanceof MentorProfile => $target->user->name,
            $target instanceof Scholarship => $target->title,
            $target instanceof MentorMessage => Str::limit($target->body, 40),
            $target instanceof MentorReview => 'a mentor review',
            default => 'deleted content',
        };
    }
}
