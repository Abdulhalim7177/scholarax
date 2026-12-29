<?php

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\CvSopDocument;
use App\Models\Mentorship;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;

class CvSopDocumentPolicy
{
    /**
     * Determine whether the user can view builder documents.
     */
    public function viewAny(User $user): bool
    {
        return true;
    }

    /**
     * Determine whether the user can view the document.
     */
    public function view(User $user, CvSopDocument $document): bool
    {
        return $document->isOwnedBy($user)
            || $user->role === UserRole::Admin
            || ($document->applicationDocuments()
                ->whereHas('reviews', fn (Builder $query) => $query
                    ->where('mentor_id', $user->id)
                    ->where('builder_document_id', $document->id))
                ->exists()
                && Mentorship::isCurrentBetween($user, $document->user_id));
    }

    /**
     * Determine whether the user can update the document.
     */
    public function update(User $user, CvSopDocument $document): bool
    {
        return $document->isOwnedBy($user) || $user->role === UserRole::Admin;
    }

    /**
     * Determine whether the user can copy, delete or choose the document as a default.
     */
    public function manage(User $user, CvSopDocument $document): bool
    {
        return $document->isOwnedBy($user);
    }

    /**
     * Determine whether the user can attach the document to an application.
     */
    public function attach(User $user, CvSopDocument $document): bool
    {
        return $document->isOwnedBy($user) || $user->role === UserRole::Admin;
    }
}
