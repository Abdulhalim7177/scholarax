<?php

namespace App\Enums;

enum ModerationAction: string
{
    case None = 'none';
    case UnpublishContent = 'unpublish_content';
    case DeleteContent = 'delete_content';
    case SuspendAuthor = 'suspend_author';

    /**
     * Get the human-readable label for the moderation action.
     */
    public function label(): string
    {
        return match ($this) {
            self::None => 'No content action',
            self::UnpublishContent => 'Unpublish the content',
            self::DeleteContent => 'Delete the content',
            self::SuspendAuthor => 'Suspend the author',
        };
    }
}
