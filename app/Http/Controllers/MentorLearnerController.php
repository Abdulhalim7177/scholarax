<?php

namespace App\Http\Controllers;

use App\Enums\MentorshipStatus;
use App\Http\Controllers\Concerns\EnsuresMentorProfile;
use App\Http\Requests\Mentor\MentorshipStatusRequest;
use App\Models\Mentorship;
use App\Support\ActivityLogger;
use App\Support\MentorWorkspaceData;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class MentorLearnerController extends Controller
{
    use EnsuresMentorProfile;

    /**
     * Display the mentor's learners.
     */
    public function index(Request $request): Response
    {
        $profile = $this->mentorProfileFor($request->user());
        $profile->loadMissing('user');

        return Inertia::render(
            'mentor-learners',
            MentorWorkspaceData::learners($profile, trim((string) $request->input('q', ''))),
        );
    }

    /**
     * Display a learner's mentorship detail for their mentor.
     */
    public function show(Request $request, Mentorship $mentorship): Response
    {
        $profile = $this->mentorProfileFor($request->user());
        $profile->loadMissing('user');

        abort_unless($mentorship->mentor_profile_id === $profile->id, 404);

        return Inertia::render(
            'mentor-learner',
            MentorWorkspaceData::learner($profile, $mentorship),
        );
    }

    /**
     * Pause, resume, or complete a mentorship.
     */
    public function update(MentorshipStatusRequest $request, Mentorship $mentorship): RedirectResponse
    {
        $profile = $this->mentorProfileFor($request->user());
        abort_unless($mentorship->mentor_profile_id === $profile->id, 404);

        $status = MentorshipStatus::from((string) $request->validated('status'));

        // Restarting gives access to the learner's documents, so only they can do it.
        if (! $mentorship->status->allowsMessages()) {
            throw ValidationException::withMessages([
                'status' => $mentorship->status === MentorshipStatus::Cancelled
                    ? __('The learner ended this mentorship.')
                    : __('This mentorship has ended. The learner can ask to start it again.'),
            ]);
        }

        if ($mentorship->status !== $status) {
            DB::transaction(fn () => $mentorship->changeStatus($status));

            ActivityLogger::log(
                $mentorship->student,
                'mentorship_updated',
                'Your mentorship is now '.Str::lower($status->label()),
                $request->user()->name,
                $mentorship,
            );
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Mentorship updated.')]);

        return back();
    }
}
