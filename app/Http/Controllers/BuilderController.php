<?php

namespace App\Http\Controllers;

use App\Enums\BuilderTemplateType;
use App\Models\CvSopDocument;
use App\Support\BuilderData;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class BuilderController extends Controller
{
    /**
     * List the student's CVs or statements.
     */
    public function index(Request $request): Response
    {
        $type = BuilderTemplateType::tryFrom($request->string('type')->toString()) ?? BuilderTemplateType::Cv;

        return Inertia::render('cv-sop-builder', BuilderData::library($request->user(), $type));
    }

    /**
     * Open a document in the editor.
     */
    public function edit(CvSopDocument $document): Response
    {
        Gate::authorize('manage', $document);

        return Inertia::render('builder-editor', BuilderData::editor($document));
    }

    /**
     * Show the finished pages of a saved document.
     */
    public function preview(Request $request, CvSopDocument $document): Response
    {
        Gate::authorize('view', $document);

        $isOwner = $document->isOwnedBy($request->user());
        $payload = BuilderData::document($document);

        // Reviewers get what is printed, not the student's applications, notes,
        // progress or anything the student chose to hide.
        if (! $isOwner) {
            $payload['attachments'] = [];
            $payload['sections'] = array_values(array_filter(
                $payload['sections'],
                fn (array $section): bool => $section['isVisible'],
            ));
            unset($payload['progress']);

            if (! $document->showsPhoto()) {
                $payload['photoUrl'] = null;
            }

            unset($payload['details']->application_notes, $payload['details']->research_interests);
        }

        return Inertia::render('builder-preview', ['document' => $payload, 'canEdit' => $isOwner]);
    }
}
