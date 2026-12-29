<?php

namespace App\Http\Controllers;

use App\Enums\MentorshipStatus;
use App\Http\Requests\Student\MentorshipRequest;
use App\Models\MentorProfile;
use App\Models\Mentorship;
use App\Support\ActivityLogger;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class MentorshipController extends Controller
{
    /**
     * Request a mentorship with a verified mentor.
     */
    public function store(MentorshipRequest $request): RedirectResponse
    {
        Gate::authorize('create', Mentorship::class);

        $student = $request->user();
        $data = $request->validated();

        $profile = MentorProfile::query()
            ->listed()
            ->with('user')
            ->findOrFail((int) $data['mentor_profile_id']);

        $existing = Mentorship::query()
            ->where('mentor_profile_id', $profile->id)
            ->where('student_id', $student->id)
            ->first();

        if ($existing instanceof Mentorship && $existing->status->allowsMessages()) {
            Inertia::flash('toast', [
                'type' => 'info',
                'message' => __('You already have a mentorship with this mentor.'),
            ]);

            return back();
        }

        if ($existing?->status === MentorshipStatus::Requested) {
            Inertia::flash('toast', [
                'type' => 'info',
                'message' => __('Your request is still waiting for a reply.'),
            ]);

            return back();
        }

        $askAgainAt = $existing?->canAskAgainAt();

        if ($askAgainAt !== null) {
            throw ValidationException::withMessages([
                'mentor_profile_id' => __('You can ask this mentor again from :date.', ['date' => $askAgainAt->format('j M Y')]),
            ]);
        }

        // One row exists per pair. An earlier start date is kept as a record that they worked together.
        $mentorship = Mentorship::query()->updateOrCreate(
            [
                'mentor_profile_id' => $profile->id,
                'student_id' => $student->id,
            ],
            [
                'status' => MentorshipStatus::Requested,
                'requested_at' => CarbonImmutable::now(),
                'ended_at' => null,
                'decline_reason' => null,
                'goals' => $data['goals'] ?? $existing?->goals,
            ],
        );

        ActivityLogger::log(
            $profile->user,
            'mentorship_requested',
            'New mentorship request',
            $student->name.' would like your guidance.',
            $mentorship,
        );

        ActivityLogger::log(
            $student,
            'mentorship_requested',
            'You requested a mentor',
            $profile->user->name,
            $mentorship,
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Mentorship requested. We will let you know when they reply.'),
        ]);

        return back();
    }
}
