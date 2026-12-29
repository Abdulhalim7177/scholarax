<?php

namespace App\Enums;

enum EmailTopic: string
{
    case Deadlines = 'deadlines';
    case Mentorships = 'mentorships';
    case Sessions = 'sessions';

    /**
     * Get the name shown in email settings.
     */
    public function label(): string
    {
        return match ($this) {
            self::Deadlines => 'Application deadlines',
            self::Mentorships => 'Mentorship requests',
            self::Sessions => 'Mentoring sessions',
        };
    }

    /**
     * Describe when an email on this topic is sent.
     */
    public function description(UserRole $role): string
    {
        return match ($this) {
            self::Deadlines => 'Reminders 14, 7 and 1 day before an application is due.',
            self::Mentorships => $role === UserRole::Mentor
                ? 'When a student asks you to mentor them.'
                : 'When a mentor accepts or declines your request.',
            self::Sessions => 'When a session is requested, scheduled, confirmed or cancelled.',
        };
    }

    /**
     * List the topics that apply to a role.
     *
     * @return list<self>
     */
    public static function forRole(UserRole $role): array
    {
        return match ($role) {
            UserRole::Student => [self::Deadlines, self::Mentorships, self::Sessions],
            UserRole::Mentor => [self::Mentorships, self::Sessions],
            UserRole::Admin => [],
        };
    }

    /**
     * Get the topic an activity is emailed under, or null when it only appears in the app.
     */
    public static function forActivity(string $type): ?self
    {
        return match ($type) {
            'mentorship_requested', 'mentorship_accepted', 'mentorship_declined' => self::Mentorships,
            'session_requested', 'session_scheduled', 'session_confirmed', 'session_cancelled' => self::Sessions,
            default => null,
        };
    }
}
