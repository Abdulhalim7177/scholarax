<?php

namespace App\Http\Controllers;

use App\Models\CvSopDocument;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class BuilderPhotoController extends Controller
{
    /**
     * Show the photograph on a CV to those who may see the CV.
     */
    public function show(Request $request, CvSopDocument $document): StreamedResponse
    {
        Gate::authorize('view', $document);
        // A hidden photograph is still the student's to see in the editor.
        abort_unless($document->isOwnedBy($request->user()) || $document->showsPhoto(), 404);
        abort_unless($document->photo_path !== null && Storage::disk('local')->exists($document->photo_path), 404);

        return Storage::disk('local')->response($document->photo_path, null, [
            'Cache-Control' => 'private, max-age=86400',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    /**
     * Store a photograph, replacing the previous one.
     */
    public function store(Request $request, CvSopDocument $document): JsonResponse
    {
        Gate::authorize('update', $document);

        // The PDF can only hold these two formats.
        $request->validate(['photo' => ['required', 'image', 'mimes:jpeg,png', 'max:2048', 'dimensions:max_width=2000,max_height=2000']]);

        $path = $request->file('photo')->store('builder-photos', 'local');
        abort_if($path === false, 500, 'Unable to store the photograph.');

        $this->replace($document, $path);

        return response()->json([
            'photoUrl' => route('builder-documents.photo', [$document, 'v' => substr(md5($path), 0, 8)], false),
        ]);
    }

    /**
     * Remove the photograph.
     */
    public function destroy(CvSopDocument $document): JsonResponse
    {
        Gate::authorize('update', $document);

        $this->replace($document, null);

        return response()->json(['photoUrl' => null]);
    }

    /**
     * Point the document at a new photograph and delete the old file.
     */
    private function replace(CvSopDocument $document, ?string $path): void
    {
        $previous = $document->photo_path;
        $document->update(['photo_path' => $path]);

        if ($previous !== null) {
            Storage::disk('local')->delete($previous);
        }
    }
}
