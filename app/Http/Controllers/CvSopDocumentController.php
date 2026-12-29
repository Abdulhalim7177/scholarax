<?php

namespace App\Http\Controllers;

use App\Actions\CreateBuilderDocument;
use App\Actions\DeleteBuilderDocument;
use App\Enums\BuilderSectionType;
use App\Enums\BuilderTemplateType;
use App\Http\Requests\Student\BuilderDocumentRequest;
use App\Http\Requests\Student\StoreBuilderDocumentRequest;
use App\Models\ApplicationDocument;
use App\Models\BuilderTemplate;
use App\Models\CvSopDocument;
use App\Models\CvSopSection;
use App\Support\ActivityLogger;
use App\Support\BuilderData;
use App\Support\BuilderProgress;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class CvSopDocumentController extends Controller
{
    private const MAX_DOCUMENTS = 50;

    /**
     * Create a CV or statement and open it.
     */
    public function store(StoreBuilderDocumentRequest $request, CreateBuilderDocument $create): RedirectResponse
    {
        $this->ensureRoomForMore($request);

        $data = $request->validated();
        $template = isset($data['builder_template_id'])
            ? BuilderTemplate::query()->findOrFail((int) $data['builder_template_id'])
            : null;

        $document = $create->handle(
            $request->user(),
            BuilderTemplateType::from($data['type']),
            $template,
            $data['title'] ?? null,
            $request->boolean('use_profile'),
        );

        return to_route('builder-documents.edit', $document);
    }

    /**
     * Save the parts of a document that changed.
     */
    public function update(BuilderDocumentRequest $request, CvSopDocument $document): JsonResponse
    {
        $data = $request->validated();
        $isCurrent = true;

        $document = DB::transaction(function () use ($document, $data, &$isCurrent): CvSopDocument {
            $document = CvSopDocument::query()->lockForUpdate()->findOrFail($document->id);

            // The answer to this save was lost and the browser sent it again.
            if ($document->last_save_id === $data['save_id']) {
                return $document;
            }

            if ($document->revision !== (int) $data['revision']) {
                $isCurrent = false;

                return $document;
            }

            $this->save($document, $data);

            return $document;
        });

        if (! $isCurrent) {
            return response()->json([
                'message' => __('This document was changed in another tab or device.'),
                'document' => BuilderData::document($document),
            ], 409);
        }

        if (! $request->boolean('autosave')) {
            ActivityLogger::log(
                $request->user(),
                'builder_saved',
                sprintf('Saved your %s', $document->type->shortLabel()),
                $document->title,
                $document,
            );
        }

        return response()->json([
            'revision' => $document->revision,
            'lastSavedAt' => $document->last_saved_at?->toIso8601String(),
            'progress' => BuilderProgress::for($document),
        ]);
    }

    /**
     * Copy a document, so a version can be adapted without touching the first.
     */
    public function duplicate(Request $request, CvSopDocument $document): RedirectResponse
    {
        Gate::authorize('manage', $document);
        $this->ensureRoomForMore($request);

        DB::transaction(function () use ($document): void {
            $copy = $document->replicate(['is_default', 'photo_path', 'revision', 'last_save_id']);
            $copy->title = Str::limit($document->title, 110, '').' (copy)';
            $copy->last_saved_at = CarbonImmutable::now();

            if ($document->photo_path !== null) {
                $path = 'builder-photos/'.Str::random(40).'.'.pathinfo($document->photo_path, PATHINFO_EXTENSION);

                if (Storage::disk('local')->copy($document->photo_path, $path)) {
                    $copy->photo_path = $path;
                }
            }

            $copy->save();

            $document->sections->each(function (CvSopSection $section) use ($copy): void {
                $copy->sections()->save($section->replicate(['document_id']));
            });
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Document duplicated.')]);

        return back();
    }

    /**
     * Make a document the one that opens first.
     */
    public function makeDefault(CvSopDocument $document): RedirectResponse
    {
        Gate::authorize('manage', $document);

        DB::transaction(function () use ($document): void {
            CvSopDocument::query()
                ->where('user_id', $document->user_id)
                ->where('type', $document->type)
                ->update(['is_default' => false]);
            $document->update(['is_default' => true]);
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Default updated.')]);

        return back();
    }

    /**
     * Delete a document. One that is on an application needs a second yes.
     */
    public function destroy(Request $request, CvSopDocument $document, DeleteBuilderDocument $delete): RedirectResponse
    {
        Gate::authorize('manage', $document);

        if ($document->applicationDocuments()->exists() && ! $request->boolean('detach')) {
            throw ValidationException::withMessages([
                'detach' => __('This document is attached to an application. Confirm that it should be removed from there too.'),
            ]);
        }

        $type = $document->type;
        $delete->handle($document);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Document deleted.')]);

        return to_route('cv-sop-builder', ['type' => $type->value]);
    }

    /**
     * Write the changed parts and move the document to its next revision.
     *
     * @param  array<string, mixed>  $data
     */
    private function save(CvSopDocument $document, array $data): void
    {
        $document->fill(Arr::only($data, ['title', 'builder_template_id']));

        foreach (['details', 'settings'] as $part) {
            if (isset($data[$part])) {
                $document->{$part} = array_filter($data[$part], fn (mixed $value): bool => $value !== null);
            }
        }

        if (isset($data['sections']) || isset($data['order'])) {
            $this->saveSections($document, $data['sections'] ?? [], $data['order'] ?? null);
        }

        if ($document->isDirty('title')) {
            ApplicationDocument::query()
                ->where('builder_document_id', $document->id)
                ->update(['title' => $document->title]);
        }

        $document->load(['sections', 'template']);
        $document->revision++;
        $document->last_save_id = $data['save_id'];
        $document->last_saved_at = CarbonImmutable::now();
        $document->status = BuilderProgress::status($document);
        $document->save();
    }

    /**
     * Write changed sections, then apply the order and remove what it leaves out.
     *
     * @param  array<int, array<string, mixed>>  $sections
     * @param  list<string>|null  $order
     */
    private function saveSections(CvSopDocument $document, array $sections, ?array $order): void
    {
        $existing = $document->sections()->get()->keyBy('key');

        foreach ($sections as $data) {
            $section = $existing->get($data['key']) ?? new CvSopSection(['key' => $data['key'], 'sort_order' => 999]);
            $type = BuilderSectionType::from($data['type']);

            // Every kind of CV section appears once, apart from the free ones.
            $isMisplaced = ! in_array($type, [BuilderSectionType::Narrative, BuilderSectionType::Custom], true)
                && $data['key'] !== $type->value;

            if ($isMisplaced || ($section->exists && $section->type !== $type)) {
                throw ValidationException::withMessages(['sections' => __('This section cannot be added.')]);
            }

            $section->fill([
                'type' => $type,
                'title' => $data['title'],
                'content' => $data['content'] ?? null,
                'entries' => array_map(
                    fn (array $entry): array => array_filter($entry, fn (mixed $value): bool => $value !== null && $value !== false),
                    array_values($data['entries']),
                ),
                'is_visible' => $data['isVisible'],
            ]);
            $section->completed_at = $section->isFilled() ? ($section->completed_at ?? CarbonImmutable::now()) : null;
            $document->sections()->save($section);
        }

        if ($order === null) {
            return;
        }

        $document->sections()->whereNotIn('key', $order)->delete();

        foreach ($order as $position => $key) {
            $document->sections()->where('key', $key)->update(['sort_order' => $position]);
        }
    }

    /**
     * Stop an account from filling the database with documents.
     */
    private function ensureRoomForMore(Request $request): void
    {
        if ($request->user()->cvSopDocuments()->count() >= self::MAX_DOCUMENTS) {
            throw ValidationException::withMessages([
                'title' => __('You have reached :count documents. Delete one you no longer need first.', ['count' => self::MAX_DOCUMENTS]),
            ]);
        }
    }
}
