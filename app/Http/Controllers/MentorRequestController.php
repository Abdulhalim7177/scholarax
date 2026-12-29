<?php

namespace App\Http\Controllers;

use App\Enums\MentorshipStatus;
use App\Http\Controllers\Concerns\EnsuresMentorProfile;
use App\Http\Requests\Mentor\MentorshipDeclineRequest;
use App\Models\MentorProfile;
use App\Models\Mentorship;
use App\Support\ActivityLogger;
use Carbon\CarbonImmutable;
use Closure;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class MentorRequestController extends Controller
{
    use EnsuresMentorProfile;

    /**
     * Accept a mentorship request, which opens the learner's work to the mentor.
     */
    public function accept(Request $request, Mentorship $mentorship): RedirectResponse
    {
        $profile = $this->mentorProfileFor($request->user());
        abort_unless($mentorship->mentor_profile_id === $profile->id, 404);

        // A mentor hidden by moderators must not gain access to new learners.
        if (! MentorProfile::query()->listed()->whereKey($profile->id)->exists()) {
            throw ValidationException::withMessages([
                'request' => __('Your profile needs to be approved before you can accept learners.'),
            ]);
        }

        $this->answer($mentorship, function (Mentorship $mentorship): void {
            $mentorship->started_at = CarbonImmutable::now();
            $mentorship->changeStatus(MentorshipStatus::Active);
        });

        ActivityLogger::log(
            $mentorship->student,
            'mentorship_accepted',
            $request->user()->name.' accepted your request',
            'You can now send messages and request a session.',
            $mentorship,
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Request accepted.')]);

        return back();
    }

    /**
     * Decline a mentorship request, optionally saying why.
     */
    public function decline(MentorshipDeclineRequest $request, Mentorship $mentorship): RedirectResponse
    {
        $profile = $this->mentorProfileFor($request->user());
        abort_unless($mentorship->mentor_profile_id === $profile->id, 404);

        $reason = $request->validated('reason');

        $this->answer($mentorship, function (Mentorship $mentorship) use ($reason): void {
            $mentorship->decline_reason = $reason;
            $mentorship->changeStatus(MentorshipStatus::Declined);
        });

        ActivityLogger::log(
            $mentorship->student,
            'mentorship_declined',
            $request->user()->name.' could not take your request',
            $reason ?? 'Other mentors may have room for you.',
            $mentorship,
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Request declined.')]);

        return back();
    }

    /**
     * Apply an answer only if the request is still waiting for one.
     *
     * @param  Closure(Mentorship): void  $apply
     */
    private function answer(Mentorship $mentorship, Closure $apply): void
    {
        DB::transaction(function () use ($mentorship, $apply): void {
            $current = Mentorship::query()->lockForUpdate()->findOrFail($mentorship->id);

            if ($current->status !== MentorshipStatus::Requested) {
                throw ValidationException::withMessages([
                    'request' => __('This request is no longer waiting for an answer.'),
                ]);
            }

            $apply($current);
        });
    }
}
