<?php

namespace App\Policies;

use App\Enums\ScholarshipStatus;
use App\Enums\UserRole;
use App\Models\Scholarship;
use App\Models\User;

class ScholarshipPolicy
{
    /**
     * Determine whether the user can view any scholarships.
     */
    public function viewAny(User $user): bool
    {
        return true;
    }

    /**
     * Determine whether the user can view the scholarship.
     */
    public function view(?User $user, Scholarship $scholarship): bool
    {
        // Closed scholarships stay readable for students who saved or applied to them.
        return $scholarship->isLive()
            || $scholarship->status === ScholarshipStatus::Closed
            || $user?->role === UserRole::Admin;
    }

    /**
     * Determine whether the user can create scholarships.
     */
    public function create(User $user): bool
    {
        return $user->role === UserRole::Admin;
    }

    /**
     * Determine whether the user can update the scholarship.
     */
    public function update(User $user, Scholarship $scholarship): bool
    {
        return $user->role === UserRole::Admin;
    }

    /**
     * Determine whether the user can approve the scholarship.
     */
    public function approve(User $user, Scholarship $scholarship): bool
    {
        return $user->role === UserRole::Admin;
    }

    /**
     * Determine whether the user can delete the scholarship.
     */
    public function delete(User $user, Scholarship $scholarship): bool
    {
        return $user->role === UserRole::Admin;
    }

    /**
     * Determine whether the user can archive the scholarship.
     */
    public function archive(User $user, Scholarship $scholarship): bool
    {
        return $user->role === UserRole::Admin;
    }

    /**
     * Determine whether the user can restore a soft-deleted scholarship.
     */
    public function restore(User $user, Scholarship $scholarship): bool
    {
        return $user->role === UserRole::Admin;
    }

    /**
     * Determine whether the user can feature or unfeature the scholarship.
     */
    public function feature(User $user, Scholarship $scholarship): bool
    {
        return $user->role === UserRole::Admin;
    }
}
