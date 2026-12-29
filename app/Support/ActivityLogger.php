<?php

namespace App\Support;

use App\Enums\EmailTopic;
use App\Models\ActivityEvent;
use App\Models\User;
use App\Notifications\ActivityEmail;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;

final class ActivityLogger
{
    /**
     * Emails one person can cause another to receive on a topic each hour.
     */
    private const EMAILS_PER_HOUR = 5;

    /**
     * Record an activity event for a user.
     *
     * @param  array<string, mixed>  $metadata
     */
    public static function log(
        User $user,
        string $type,
        string $title,
        ?string $body = null,
        ?Model $subject = null,
        array $metadata = [],
    ): ActivityEvent {
        $isOwnAction = Auth::id() === $user->id;

        $event = $user->activityEvents()->create([
            'type' => $type,
            'title' => $title,
            'body' => $body,
            'subject_type' => $subject === null ? null : $subject::class,
            'subject_id' => $subject?->getKey(),
            'metadata' => $metadata === [] ? null : $metadata,
            // People do not need to be alerted about their own actions.
            'read_at' => $isOwnAction ? now() : null,
        ]);

        $topic = EmailTopic::forActivity($type);

        if ($topic !== null && ! $isOwnAction) {
            // Repeating an action, such as asking and withdrawing, must not flood someone's inbox.
            RateLimiter::attempt(
                'activity-email:'.(Auth::id() ?? 'system').':'.$user->id.':'.$topic->value,
                self::EMAILS_PER_HOUR,
                fn () => $user->notify(new ActivityEmail($event, $topic)),
                3600,
            );
        }

        return $event;
    }
}
