<?php

namespace App\Support;

use App\Enums\MentorSessionStatus;
use App\Enums\MentorshipStatus;
use App\Models\MentorMessage;
use App\Models\MentorReview;
use App\Models\MentorSession;
use App\Models\Mentorship;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;

/**
 * Builds the student-facing view of mentorships, sessions, and messages.
 */
final class MentorshipData
{
    /**
     * Build the "My mentors" page payload.
     *
     * @return array<string, mixed>
     */
    public static function index(User $student): array
    {
        $mentorships = $student->mentorships()
            ->with([
                'mentorProfile.user',
                'review',
                'sessions' => fn ($query) => $query->reorder()->orderByDesc('scheduled_at'),
            ])
            ->withCount(['messages as unread_count' => fn (Builder $query) => $query
                ->where('recipient_id', $student->id)
                ->whereNull('read_at')])
            // A withdrawn request leaves nothing to show.
            ->where(fn (Builder $query) => $query
                ->whereNotNull('started_at')
                ->orWhere('status', '!=', MentorshipStatus::Cancelled))
            ->get();

        return [
            'mentorships' => $mentorships
                ->map(fn (Mentorship $mentorship) => self::mentorship($mentorship))
                ->values()
                ->all(),
        ];
    }

    /**
     * Build the student inbox and mark the open conversation as read.
     *
     * @return array<string, mixed>
     */
    public static function messages(User $student, ?int $mentorshipId): array
    {
        $mentorships = $student->mentorships()
            ->started()
            ->with(['mentorProfile.user', 'latestMessage'])
            ->withCount(['messages as unread_count' => fn (Builder $query) => $query
                ->where('recipient_id', $student->id)
                ->whereNull('read_at')])
            ->get()
            ->sortByDesc(fn (Mentorship $mentorship) => $mentorship->latestMessage?->created_at->timestamp ?? 0)
            ->values();

        $active = $mentorships->firstWhere('id', $mentorshipId) ?? $mentorships->first();

        if ($active instanceof Mentorship) {
            MentorMessage::query()
                ->where('mentorship_id', $active->id)
                ->where('recipient_id', $student->id)
                ->whereNull('read_at')
                ->update(['read_at' => CarbonImmutable::now()]);
        }

        return [
            'conversations' => $mentorships
                ->map(fn (Mentorship $mentorship) => [
                    'mentorshipId' => $mentorship->id,
                    'name' => $mentorship->mentorProfile->user->name,
                    'initials' => AdminData::initials($mentorship->mentorProfile->user->name),
                    'lastMessage' => $mentorship->latestMessage?->body,
                    'lastMessageAt' => $mentorship->latestMessage?->created_at?->diffForHumans(),
                    'unread' => $active?->id === $mentorship->id ? 0 : (int) ($mentorship->unread_count ?? 0),
                    'tone' => AdminData::accent($mentorship->id),
                ])
                ->all(),
            'active' => $active instanceof Mentorship
                ? [
                    'mentorshipId' => $active->id,
                    'name' => $active->mentorProfile->user->name,
                    'initials' => AdminData::initials($active->mentorProfile->user->name),
                    'subtitle' => $active->mentorProfile->headline ?? 'Mentor',
                    'canMessage' => $active->status->allowsMessages(),
                ]
                : null,
            'thread' => $active instanceof Mentorship
                ? $active->messages()
                    ->get()
                    ->map(fn (MentorMessage $message) => [
                        'id' => $message->id,
                        'body' => $message->body,
                        'mine' => $message->sender_id === $student->id,
                        'sentAt' => $message->created_at?->toIso8601String(),
                        'read' => $message->read_at !== null,
                    ])
                    ->values()
                    ->all()
                : [],
        ];
    }

    /**
     * List the mentors a student can ask to review a document.
     *
     * @return array<int, array{value: string, label: string}>
     */
    public static function reviewers(User $student): array
    {
        return $student->mentorships()
            ->active()
            ->with('mentorProfile.user')
            ->get()
            ->map(fn (Mentorship $mentorship) => [
                'value' => (string) $mentorship->id,
                'label' => $mentorship->mentorProfile->user->name,
            ])
            ->values()
            ->all();
    }

    /**
     * Transform a mentorship for the student.
     *
     * @return array<string, mixed>
     */
    private static function mentorship(Mentorship $mentorship): array
    {
        $profile = $mentorship->mentorProfile;
        $review = $mentorship->review;

        return [
            'id' => $mentorship->id,
            'status' => $mentorship->status->value,
            'statusLabel' => $mentorship->status->label(),
            'goals' => $mentorship->goals,
            'startedAt' => $mentorship->started_at?->toIso8601String(),
            'unread' => (int) ($mentorship->unread_count ?? 0),
            'canRequestSession' => $mentorship->status->isActive(),
            'hasStarted' => $mentorship->started_at !== null,
            'isPending' => $mentorship->status === MentorshipStatus::Requested,
            'declineReason' => $mentorship->decline_reason,
            'canAskAgainAt' => $mentorship->canAskAgainAt()?->toIso8601String(),
            'canRestart' => $mentorship->canBeRequested(),
            'canEnd' => $mentorship->status->allowsMessages(),
            'canReview' => self::canReview($mentorship),
            'mentor' => [
                'id' => $profile->id,
                'name' => $profile->user->name,
                'headline' => $profile->headline,
                'initials' => AdminData::initials($profile->user->name),
                'avatarUrl' => $profile->user->avatar_url,
                'tone' => AdminData::accent($profile->id),
            ],
            'review' => $review instanceof MentorReview
                ? ['rating' => $review->rating, 'comment' => $review->comment]
                : null,
            'sessions' => $mentorship->sessions
                ->map(fn (MentorSession $session) => [
                    'id' => $session->id,
                    'topic' => $session->topic,
                    'scheduledAt' => $session->scheduled_at->toIso8601String(),
                    'duration' => $session->duration_minutes,
                    'status' => $session->status->value,
                    'statusLabel' => $session->status->label(),
                    'meetingUrl' => $session->status === MentorSessionStatus::Confirmed ? $session->meeting_url : null,
                    'canCancel' => $session->status->isUpcoming(),
                ])
                ->values()
                ->all(),
        ];
    }

    /**
     * A student can rate a mentor once they have completed a session together.
     */
    public static function canReview(Mentorship $mentorship): bool
    {
        return $mentorship->sessions->contains(
            fn (MentorSession $session) => $session->status === MentorSessionStatus::Completed,
        );
    }
}
