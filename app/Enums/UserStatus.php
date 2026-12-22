<?php

namespace App\Enums;

enum UserStatus: string
{
    case Active = 'active';
    case Suspended = 'suspended';

    /**
     * Get the human-readable label for the user status.
     */
    public function label(): string
    {
        return match ($this) {
            self::Active => 'Active',
            self::Suspended => 'Suspended',
        };
    }

    /**
     * Determine whether the user can sign in and use the platform.
     */
    public function isActive(): bool
    {
        return $this === self::Active;
    }
}
