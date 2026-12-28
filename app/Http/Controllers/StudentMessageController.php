<?php

namespace App\Http\Controllers;

use App\Http\Requests\Student\StudentMessageRequest;
use App\Models\Mentorship;
use App\Support\MentorshipData;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class StudentMessageController extends Controller
{
    /**
     * Show the student's conversations.
     */
    public function index(Request $request): Response
    {
        return Inertia::render('messages', MentorshipData::messages(
            $request->user(),
            $request->filled('mentorship') ? $request->integer('mentorship') : null,
        ));
    }

    /**
     * Send a message to a mentor.
     */
    public function store(StudentMessageRequest $request): RedirectResponse
    {
        $mentorship = Mentorship::query()
            ->with('mentorProfile')
            ->findOrFail((int) $request->validated('mentorship_id'));

        if (! $mentorship->status->allowsMessages()) {
            throw ValidationException::withMessages([
                'body' => __('This mentorship has ended, so new messages cannot be sent.'),
            ]);
        }

        $mentorship->messages()->create([
            'sender_id' => $request->user()->id,
            'recipient_id' => $mentorship->mentorProfile->user_id,
            'body' => (string) $request->validated('body'),
        ]);

        return to_route('messages.index', ['mentorship' => $mentorship->id]);
    }
}
