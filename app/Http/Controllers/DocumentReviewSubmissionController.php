<?php

namespace App\Http\Controllers;

use App\Enums\ApplicationDocumentStatus;
use App\Enums\DocumentReviewPriority;
use App\Enums\DocumentReviewStatus;
use App\Http\Requests\Student\DocumentReviewSubmissionRequest;
use App\Models\Application;
use App\Models\ApplicationDocument;
use App\Models\DocumentReview;
use App\Models\Mentorship;
use App\Support\ActivityLogger;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class DocumentReviewSubmissionController extends Controller
{
    /**
     * Ask a mentor to review an application document.
     */
    public function __invoke(
        DocumentReviewSubmissionRequest $request,
        Application $application,
        ApplicationDocument $document,
    ): RedirectResponse {
        abort_unless($application->isOwnedBy($request->user()), 403);
        abort_unless($document->application_id === $application->id, 404);

        if (! $document->hasFile() && $document->builder_document_id === null) {
            throw ValidationException::withMessages([
                'mentorship_id' => __('Upload a file before requesting a review.'),
            ]);
        }

        $mentorship = Mentorship::query()
            ->with('mentorProfile.user')
            ->findOrFail((int) $request->validated('mentorship_id'));
        $mentor = $mentorship->mentorProfile->user;

        $review = DocumentReview::query()->firstOrNew([
            'application_document_id' => $document->id,
            'mentor_id' => $mentor->id,
        ]);

        if ($review->exists && $review->status->isOpen()) {
            throw ValidationException::withMessages([
                'mentorship_id' => __(':name is already reviewing this document.', ['name' => $mentor->name]),
            ]);
        }

        $now = CarbonImmutable::now();
        $deadline = $application->deadline_at;
        $isUrgent = $deadline !== null && $deadline->lessThanOrEqualTo($now->addWeek());

        DB::transaction(function () use ($application, $deadline, $document, $isUrgent, $now, $review): void {
            $review->fill([
                'builder_document_id' => $document->builder_document_id,
                'status' => DocumentReviewStatus::Pending,
                'priority' => $isUrgent ? DocumentReviewPriority::High : DocumentReviewPriority::Normal,
                'due_at' => $deadline !== null && $deadline->isFuture()
                    ? $now->addDays(5)->min($deadline)
                    : $now->addDays(5),
                'reviewed_at' => null,
                // The last round's feedback must not be sent again by accident.
                'feedback' => null,
            ])->save();

            $document->update([
                'status' => ApplicationDocumentStatus::Submitted,
                'submitted_at' => $now,
            ]);

            $application->recalculateProgress();
        });

        ActivityLogger::log(
            $mentor,
            'review_requested',
            'New document to review',
            $request->user()->name.' · '.$document->title,
            $document,
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Sent to :name for review.', ['name' => $mentor->name]),
        ]);

        return back();
    }
}
