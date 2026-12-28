<?php

namespace App\Http\Controllers;

use App\Enums\ReportStatus;
use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Http\Requests\ContentReportRequest;
use App\Models\ContentReport;
use App\Models\MentorMessage;
use App\Models\MentorProfile;
use App\Models\MentorReview;
use App\Models\Scholarship;
use App\Models\User;
use App\Support\ActivityLogger;
use App\Support\PlatformSettings;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;

class ContentReportController extends Controller
{
    /**
     * Report content to the moderation team.
     */
    public function __invoke(ContentReportRequest $request): RedirectResponse
    {
        $user = $request->user();
        $target = $this->target((string) $request->validated('type'), (int) $request->validated('id'), $user);

        $report = ContentReport::query()->firstOrCreate(
            [
                'reporter_id' => $user->id,
                'reportable_type' => $target->getMorphClass(),
                'reportable_id' => $target->getKey(),
                'status' => ReportStatus::Open,
            ],
            [
                'reason' => $request->validated('reason'),
                'details' => $request->validated('details'),
            ],
        );

        if ($report->wasRecentlyCreated && PlatformSettings::enabled('report_notifications')) {
            User::query()
                ->where('role', UserRole::Admin)
                ->where('status', UserStatus::Active)
                ->each(fn (User $admin) => ActivityLogger::log(
                    $admin,
                    'content_reported',
                    'New report to review',
                    ucfirst((string) $request->validated('type')).' · '.$report->reason->label(),
                    $report,
                ));
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Thanks. Our moderation team will take a look.'),
        ]);

        return back();
    }

    /**
     * Resolve the reported record, limited to content the reporter can see.
     */
    private function target(string $type, int $id, User $user): Model
    {
        if ($type === 'mentor') {
            $profile = MentorProfile::query()->findOrFail($id);
            Gate::authorize('view', $profile);

            return $profile;
        }

        if ($type === 'scholarship') {
            $scholarship = Scholarship::query()->findOrFail($id);
            Gate::authorize('view', $scholarship);

            return $scholarship;
        }

        if ($type === 'message') {
            return MentorMessage::query()->where('recipient_id', $user->id)->findOrFail($id);
        }

        $review = MentorReview::query()
            ->where('is_published', true)
            ->where('student_id', '!=', $user->id)
            ->findOrFail($id);
        Gate::authorize('view', $review->mentorProfile);

        return $review;
    }
}
