<?php

namespace App\Http\Controllers;

use App\Enums\MentorshipStatus;
use App\Enums\VerificationStatus;
use App\Models\ContentReport;
use App\Models\Country;
use App\Models\ExpertiseTag;
use App\Models\MentorProfile;
use App\Support\AdminAudit;
use App\Support\AdminData;
use App\Support\MentorData;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class AdminMentorController extends Controller
{
    /**
     * Display the mentor verification workspace.
     */
    public function index(Request $request): Response
    {
        $filters = [
            'q' => trim((string) $request->input('q', '')),
            'status' => (string) $request->input('status', ''),
        ];

        $query = MentorProfile::query()
            ->with(['user', 'country', 'expertiseTags'])
            ->withCount([
                'mentorships as active_learners_count' => fn (Builder $query) => $query
                    ->where('status', MentorshipStatus::Active),
            ]);

        $status = VerificationStatus::tryFrom($filters['status']);

        if ($status !== null) {
            $query->where('verification_status', $status);
        }

        if ($filters['q'] !== '') {
            $like = '%'.$filters['q'].'%';

            $query->where(function (Builder $query) use ($like): void {
                $query
                    ->whereHas('user', fn (Builder $user) => $user->where('name', 'like', $like))
                    ->orWhere('headline', 'like', $like)
                    ->orWhere('current_role', 'like', $like)
                    ->orWhere('organization', 'like', $like)
                    ->orWhereHas('expertiseTags', fn (Builder $tag) => $tag->where('name', 'like', $like));
            });
        }

        $mentors = $query
            ->orderByRaw("case when verification_status = 'pending' then 0 else 1 end")
            ->latest()
            ->paginate(10)
            ->withQueryString()
            ->through(fn (MentorProfile $profile) => $this->row($profile));

        return Inertia::render('admin-mentors', [
            'mentors' => $mentors,
            'filters' => $filters,
            'statuses' => [
                ['value' => '', 'label' => 'All mentors'],
                ['value' => VerificationStatus::Pending->value, 'label' => 'Pending verification'],
                ['value' => VerificationStatus::Verified->value, 'label' => 'Verified'],
                ['value' => VerificationStatus::Rejected->value, 'label' => 'Rejected'],
            ],
            'stats' => [
                'verified' => MentorProfile::query()->verified()->count(),
                'pending' => MentorProfile::query()
                    ->where('verification_status', VerificationStatus::Pending)
                    ->count(),
                'featured' => MentorProfile::query()->featured()->count(),
                'averageRating' => number_format(
                    (float) (MentorProfile::query()->verified()->avg('rating_avg') ?? 0),
                    1,
                ),
            ],
        ]);
    }

    /**
     * Display a single mentor profile with moderation context.
     */
    public function show(MentorProfile $mentorProfile): Response
    {
        Gate::authorize('view', $mentorProfile);

        $mentorProfile->load([
            'user',
            'country',
            'expertiseTags',
            'availabilitySlots',
            'mentorships.student',
            'reviews.student',
        ]);

        $reports = ContentReport::query()
            ->with('reporter:id,name')
            ->where('reportable_type', $mentorProfile->getMorphClass())
            ->where('reportable_id', $mentorProfile->id)
            ->latest()
            ->take(10)
            ->get();

        return Inertia::render('admin-mentor-detail', [
            'mentor' => [
                ...$this->row($mentorProfile),
                'email' => $mentorProfile->user->email,
                'bio' => $mentorProfile->bio,
                'languages' => $mentorProfile->languages ?? [],
                'yearsExperience' => $mentorProfile->years_experience,
                'linkedinUrl' => $mentorProfile->linkedin_url,
                'websiteUrl' => $mentorProfile->website_url,
                'verifiedAt' => $mentorProfile->verified_at?->toIso8601String(),
                'verificationNote' => $mentorProfile->verification_note,
                'availability' => $mentorProfile->availability_status->value,
                'availabilityLabel' => $mentorProfile->availability_status->label(),
                'responseTime' => $mentorProfile->responseTimeLabel(),
                'joinedAt' => $mentorProfile->user->created_at?->toIso8601String(),
                'sessions' => $mentorProfile->sessions_count,
                'isFeatured' => $mentorProfile->is_featured,
            ],
            'expertise' => $mentorProfile->expertiseTags
                ->map(fn (ExpertiseTag $tag) => ['id' => $tag->id, 'name' => $tag->name])
                ->values(),
            'availabilitySlots' => $mentorProfile->availabilitySlots
                ->map(fn ($slot) => [
                    'id' => $slot->id,
                    'weekday' => $slot->weekday,
                    'weekdayLabel' => MentorData::weekdayLabel($slot->weekday),
                    'startTime' => $slot->start_time,
                    'endTime' => $slot->end_time,
                    'timezone' => $slot->timezone,
                    'isActive' => $slot->is_active,
                ])
                ->values(),
            'learners' => $mentorProfile->mentorships
                ->whereNotNull('started_at')
                ->take(10)
                ->map(fn ($mentorship) => [
                    'id' => $mentorship->id,
                    'name' => $mentorship->student->name,
                    'email' => $mentorship->student->email,
                    'goal' => $mentorship->goals,
                    'status' => $mentorship->status->value,
                    'statusLabel' => $mentorship->status->label(),
                    'startedAt' => $mentorship->started_at?->toIso8601String(),
                    'userId' => $mentorship->student->id,
                ])
                ->values(),
            'reviews' => $mentorProfile->reviews
                ->take(10)
                ->map(fn ($review) => [
                    'id' => $review->id,
                    'rating' => $review->rating,
                    'comment' => $review->comment,
                    'student' => $review->student->name,
                    'published' => $review->is_published,
                    'createdAt' => $review->created_at?->toIso8601String(),
                ])
                ->values(),
            'reports' => $reports->map(fn (ContentReport $report) => [
                'id' => $report->id,
                'reasonLabel' => $report->reason->label(),
                'status' => $report->status->value,
                'statusLabel' => $report->status->label(),
                'details' => $report->details,
                'reporter' => optional($report->reporter)->name ?? 'Deleted user',
                'createdAt' => $report->created_at?->toIso8601String(),
            ])->values(),
        ]);
    }

    /**
     * Toggle whether the mentor is featured in the directory.
     */
    public function toggleFeature(Request $request, MentorProfile $mentorProfile): RedirectResponse
    {
        Gate::authorize('feature', $mentorProfile);

        $mentorProfile->forceFill(['is_featured' => ! $mentorProfile->is_featured])->save();

        AdminAudit::record(
            $request->user(),
            'mentor.featured_toggled',
            $mentorProfile->is_featured
                ? __('Featured :name in the mentor directory.', ['name' => $mentorProfile->user->name])
                : __('Removed :name from the featured mentors.', ['name' => $mentorProfile->user->name]),
            $mentorProfile,
            ['is_featured' => $mentorProfile->is_featured],
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Mentor directory updated.')]);

        return back();
    }

    /**
     * Build the shared mentor row payload.
     *
     * @return array<string, mixed>
     */
    private function row(MentorProfile $profile): array
    {
        $tag = $profile->expertiseTags->first();

        return [
            'id' => $profile->id,
            'name' => $profile->user->name,
            'headline' => $profile->headline,
            'specialty' => $tag instanceof ExpertiseTag ? $tag->name : $profile->current_role,
            'organization' => $profile->organization,
            'country' => $profile->country instanceof Country ? $profile->country->name : null,
            'status' => $profile->verification_status->value,
            'statusLabel' => match ($profile->verification_status) {
                VerificationStatus::Verified => 'Verified',
                VerificationStatus::Pending => 'Pending verification',
                VerificationStatus::Rejected => 'Rejected',
            },
            'rating' => $profile->rating_avg > 0 ? number_format((float) $profile->rating_avg, 1) : null,
            'reviews' => $profile->reviews_count,
            'learners' => (int) ($profile->active_learners_count ?? 0),
            'initials' => AdminData::initials($profile->user->name),
            'tone' => AdminData::accent($profile->id),
            'isFeatured' => $profile->is_featured,
        ];
    }
}
