<?php

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\User;

class UserPolicy
{
    /**
     * Determine whether the user can browse the user directory.
     */
    public function viewAny(User $user): bool
    {
        return $user->role === UserRole::Admin;
    }

    /**
     * Determine whether the user can inspect another user.
     */
    public function view(User $user, User $target): bool
    {
        return $user->role === UserRole::Admin;
    }

    /**
     * Determine whether the user can change a user's role.
     */
    public function updateRole(User $user): bool
    {
        return $user->role === UserRole::Admin;
    }

    /**
     * Determine whether the user can suspend or reactivate an account.
     */
    public function suspend(User $user): bool
    {
        return $user->role === UserRole::Admin;
    }

    /**
     * Determine whether the user can mark an email address as verified.
     */
    public function verifyEmail(User $user): bool
    {
        return $user->role === UserRole::Admin;
    }

    /**
     * Determine whether the user can delete an account.
     */
    public function delete(User $user, User $target): bool
    {
        return $user->role === UserRole::Admin;
    }
}
