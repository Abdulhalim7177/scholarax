<?php

namespace App\Enums;

enum MentorshipStatus: string
{
    case Requested = 'requested';
    case Declined = 'declined';
    case Active = 'active';
    case Paused = 'paused';
    case Completed = 'completed';
    case Cancelled = 'cancelled';

    /**
     * Get the human-readable label for the status.
     */
    public function label(): string
    {
        return match ($this) {
            self::Requested => 'Waiting for a reply',
            self::Declined => 'Declined',
            self::Active => 'Active',
            self::Paused => 'Paused',
            self::Completed => 'Completed',
            self::Cancelled => 'Cancelled',
        };
    }

    /**
     * Determine whether the mentorship is active.
     */
    public function isActive(): bool
    {
        return $this === self::Active;
    }

    /**
     * Determine whether both sides can still message each other.
     */
    public function allowsMessages(): bool
    {
        return in_array($this, [self::Active, self::Paused], true);
    }
}
