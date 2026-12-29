<?php

namespace App\Actions;

use App\Models\Application;
use App\Models\ApplicationDocument;
use App\Models\CvSopDocument;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class DeleteBuilderDocument
{
    /**
     * Delete a document and take it off every application it was attached to.
     */
    public function handle(CvSopDocument $document): void
    {
        DB::transaction(function () use ($document): void {
            // Includes archived applications, which the relation leaves out.
            $attached = ApplicationDocument::query()->where('builder_document_id', $document->id)->get();
            $attached->each(fn (ApplicationDocument $item) => self::detach($item));

            $document->delete();

            if ($document->is_default) {
                CvSopDocument::query()
                    ->where('user_id', $document->user_id)
                    ->where('type', $document->type)
                    ->latest('last_saved_at')
                    ->first()
                    ?->update(['is_default' => true]);
            }

            Application::query()
                ->whereKey($attached->pluck('application_id'))
                ->get()
                ->each(fn (Application $application) => $application->recalculateProgress());
        });

        if ($document->photo_path !== null) {
            Storage::disk('local')->delete($document->photo_path);
        }
    }

    /**
     * Take a builder document off an application, keeping an uploaded file.
     */
    public static function detach(ApplicationDocument $attached): void
    {
        $attached->hasFile()
            ? $attached->update(['builder_document_id' => null])
            : $attached->delete();
    }
}
