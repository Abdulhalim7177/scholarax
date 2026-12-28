<?php

namespace App\Http\Controllers;

use App\Enums\VerificationStatus;
use App\Http\Requests\Admin\MentorVerificationRequest;
use App\Models\MentorProfile;
use App\Support\ActivityLogger;
use App\Support\AdminAudit;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;

class AdminMentorVerificationController extends Controller
{
    /**
     * Mark a mentor profile as verified.
     */
    public function verify(MentorVerificationRequest $request, MentorProfile $mentorProfile): RedirectResponse
    {
        Gate::authorize('verify', MentorProfile::class);

        $mentorProfile->forceFill([
            'verification_status' => VerificationStatus::Verified,
            'verified_at' => CarbonImmutable::now(),
            'rejected_at' => null,
            'verification_note' => null,
        ])->save();

        ActivityLogger::log(
            $mentorProfile->user,
            'mentor_verified',
            'Your mentor profile was verified',
            $mentorProfile->headline,
            $mentorProfile,
        );

        AdminAudit::record(
            $request->user(),
            'mentor.verified',
            __('Verified the mentor profile for :name.', ['name' => $mentorProfile->user->name]),
            $mentorProfile,
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Mentor verified.')]);

        return back();
    }

    /**
     * Reject a mentor's verification request.
     */
    public function reject(MentorVerificationRequest $request, MentorProfile $mentorProfile): RedirectResponse
    {
        Gate::authorize('verify', MentorProfile::class);

        $note = $request->validated('note');

        $mentorProfile->forceFill([
            'verification_status' => VerificationStatus::Rejected,
            'verified_at' => null,
            'rejected_at' => CarbonImmutable::now(),
            'verification_note' => $note,
        ])->save();

        ActivityLogger::log(
            $mentorProfile->user,
            'mentor_rejected',
            'Your mentor verification needs attention',
            $note ?? $mentorProfile->headline,
            $mentorProfile,
        );

        AdminAudit::record(
            $request->user(),
            'mentor.rejected',
            __('Rejected the mentor verification for :name.', ['name' => $mentorProfile->user->name]),
            $mentorProfile,
            ['note' => $note],
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Verification rejected.')]);

        return back();
    }
}
