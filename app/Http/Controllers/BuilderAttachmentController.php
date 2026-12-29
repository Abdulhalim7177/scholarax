<?php

namespace App\Http\Controllers;

use App\Actions\DeleteBuilderDocument;
use App\Enums\ApplicationDocumentStatus;
use App\Http\Requests\Student\BuilderAttachmentRequest;
use App\Models\Application;
use App\Models\CvSopDocument;
use App\Support\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class BuilderAttachmentController extends Controller
{
    /**
     * Attach the document to an application, or swap it for one already there.
     */
    public function store(BuilderAttachmentRequest $request, CvSopDocument $document): RedirectResponse
    {
        Gate::authorize('attach', $document);

        $application = Application::query()->findOrFail((int) $request->validated('application_id'));
        abort_unless($application->student_id === $document->user_id, 403);

        $type = $document->type->applicationDocumentType();
        $replaces = $request->validated('replaces');

        DB::transaction(function () use ($application, $document, $replaces, $type): void {
            $attached = $application->documents()->where('builder_document_id', $document->id)->first();

            if ($attached !== null) {
                $attached->update(['type' => $type, 'title' => $document->title]);
            } elseif ($replaces !== null) {
                $current = $application->documents()->findOrFail((int) $replaces);

                if ($current->type !== $type) {
                    throw ValidationException::withMessages([
                        'replaces' => __('A CV can only replace a CV, and a statement only a statement.'),
                    ]);
                }

                // Reviews asked for the document that is being replaced. Finished
                // ones stay as a record, but give no access to the new one.
                $current->reviews()->open()->delete();
                $current->update([
                    'builder_document_id' => $document->id,
                    'title' => $document->title,
                    'version' => $current->version + 1,
                    'status' => ApplicationDocumentStatus::Draft,
                    'submitted_at' => null,
                ]);
            } else {
                $application->documents()->create([
                    'builder_document_id' => $document->id,
                    'type' => $type,
                    'title' => $document->title,
                    'version' => 1,
                    'status' => ApplicationDocumentStatus::Draft,
                ]);
            }

            $application->recalculateProgress();
        });

        ActivityLogger::log($request->user(), 'builder_attached', 'Attached a builder document', $document->title, $application);
        Inertia::flash('toast', ['type' => 'success', 'message' => __('Document attached to your application.')]);

        return back();
    }

    /**
     * Take the document off an application.
     */
    public function destroy(Request $request, CvSopDocument $document, Application $application): RedirectResponse
    {
        Gate::authorize('attach', $document);
        abort_unless($application->student_id === $document->user_id, 403);

        $attached = $application->documents()->where('builder_document_id', $document->id)->first();

        if ($attached !== null) {
            DeleteBuilderDocument::detach($attached);
            $application->recalculateProgress();
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Document detached from your application.')]);

        return back();
    }
}
