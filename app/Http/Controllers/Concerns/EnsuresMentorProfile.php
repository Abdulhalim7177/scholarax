<?php

namespace App\Http\Controllers\Concerns;

use App\Enums\AvailabilityStatus;
use App\Enums\UserRole;
use App\Enums\VerificationStatus;
use App\Models\MentorProfile;
use App\Models\User;

trait EnsuresMentorProfile
{
    /**
     * Get or create the mentor profile for the given user.
     */
    protected function mentorProfileFor(User $user): MentorProfile
    {
        // Administrators can look around without joining the verification queue.
        if ($user->role === UserRole::Admin) {
            return $user->mentorProfile ?? $user->mentorProfile()->make($this->newProfileAttributes());
        }

        return $user->mentorProfile()->firstOrCreate([], $this->newProfileAttributes());
    }

    /**
     * Get the attributes for a mentor who has not completed a profile yet.
     *
     * @return array<string, mixed>
     */
    private function newProfileAttributes(): array
    {
        return [
            'verification_status' => VerificationStatus::Pending,
            'availability_status' => AvailabilityStatus::Available,
            'response_time_minutes' => 240,
            'rating_avg' => 0,
            'reviews_count' => 0,
            'learners_count' => 0,
            'sessions_count' => 0,
            'is_featured' => false,
            'languages' => [],
        ];
    }
}
