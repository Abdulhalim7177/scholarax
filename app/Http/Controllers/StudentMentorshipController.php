<?php

namespace App\Http\Controllers;

use App\Enums\MentorshipStatus;
use App\Http\Requests\Student\MentorReviewRequest;
use App\Models\MentorReview;
use App\Models\Mentorship;
use App\Support\ActivityLogger;
use App\Support\MentorshipData;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class StudentMentorshipController extends Controller
{
    /**
     * Show the student's mentors and sessions.
     */
    public function index(Request $request): Response
    {
        return Inertia::render('my-mentors', MentorshipData::index($request->user()));
    }

    /**
     * End a mentorship from the student's side.
     */
    public function destroy(Request $request, Mentorship $mentorship): RedirectResponse
    {
        abort_unless($mentorship->isStudent($request->user()), 403);

        if ($mentorship->status === MentorshipStatus::Requested) {
            $mentorship->changeStatus(MentorshipStatus::Cancelled);

            Inertia::flash('toast', ['type' => 'success', 'message' => __('Request withdrawn.')]);

            return back();
        }

        if ($mentorship->status->allowsMessages()) {
            DB::transaction(fn () => $mentorship->changeStatus(MentorshipStatus::Cancelled));

            ActivityLogger::log(
                $mentorship->mentorProfile->user,
                'mentorship_ended',
                'A learner ended their mentorship',
                $request->user()->name,
                $mentorship,
            );
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Mentorship ended.')]);

        return back();
    }

    /**
     * Rate a mentor after a completed session.
     */
    public function review(MentorReviewRequest $request, Mentorship $mentorship): RedirectResponse
    {
        $student = $request->user();
        abort_unless($mentorship->isStudent($student), 403);
        abort_unless(MentorshipData::canReview($mentorship), 403, __('You can rate a mentor after a completed session.'));

        DB::transaction(function () use ($mentorship, $request, $student): void {
            // Publication is left alone so an edit cannot undo a moderation decision.
            MentorReview::query()->updateOrCreate(
                ['mentorship_id' => $mentorship->id],
                [
                    'student_id' => $student->id,
                    'mentor_profile_id' => $mentorship->mentor_profile_id,
                    'rating' => (int) $request->validated('rating'),
                    'comment' => $request->validated('comment'),
                ],
            );

            $mentorship->mentorProfile->refreshStats();
        });

        ActivityLogger::log(
            $mentorship->mentorProfile->user,
            'mentor_reviewed',
            'A learner left you a rating',
            $request->validated('rating').' out of 5',
            $mentorship,
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Thanks for rating your mentor.')]);

        return back();
    }
}
