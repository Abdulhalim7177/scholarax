<?php

namespace App\Support;

use App\Enums\UserRole;
use App\Models\ActivityEvent;
use App\Models\Application;
use App\Models\ApplicationDocument;
use App\Models\ApplicationTask;
use App\Models\ContentReport;
use App\Models\CvSopDocument;
use App\Models\MentorProfile;
use App\Models\MentorSession;
use App\Models\Mentorship;
use App\Models\Scholarship;
use App\Models\User;

/**
 * Finds the page where the recipient can act on a notification.
 */
final class NotificationTarget
{
    /**
     * Get the destination, or null when there is nothing to open.
     */
    public static function url(ActivityEvent $event, User $user): ?string
    {
        if ($event->type === 'weekly_platform_digest') {
            return '/admin-reports';
        }

        $subject = $event->subject;
        $isMentor = $user->role === UserRole::Mentor;

        return match (true) {
            $subject instanceof Application => self::application($subject->id, $user),
            $subject instanceof ApplicationTask => self::application($subject->application_id, $user),
            $subject instanceof ApplicationDocument => $isMentor
                ? '/mentor-review-queue'
                : self::application($subject->application_id, $user),
            $subject instanceof MentorSession => $isMentor ? '/mentor-sessions' : '/mentorships',
            $subject instanceof Mentorship => $isMentor ? '/mentor-learners/'.$subject->id : '/mentorships',
            $subject instanceof Scholarship => '/scholarships/'.$subject->slug,
            $subject instanceof CvSopDocument => '/cv-sop-builder/documents/'.$subject->id,
            $subject instanceof MentorProfile => $isMentor ? '/mentor-profile' : '/mentors/'.$subject->id,
            $subject instanceof ContentReport && $user->role === UserRole::Admin => '/admin-moderation',
            default => null,
        };
    }

    /**
     * Get the application page, which only its student can open.
     */
    private static function application(int $applicationId, User $user): ?string
    {
        return $user->role === UserRole::Student ? '/applications/'.$applicationId : null;
    }
}
