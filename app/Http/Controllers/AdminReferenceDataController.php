<?php

namespace App\Http\Controllers;

use App\Models\Country;
use App\Models\ExpertiseTag;
use App\Models\FieldOfStudy;
use App\Models\StudyLevel;
use App\Support\AdminAudit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AdminReferenceDataController extends Controller
{
    /**
     * Display the shared reference data used across the platform.
     */
    public function index(): Response
    {
        return Inertia::render('admin-reference-data', [
            'countries' => Country::query()
                ->withCount(['scholarships', 'eligibleScholarships', 'studentProfiles', 'mentorProfiles'])
                ->orderBy('name')
                ->get()
                ->map(fn (Country $country) => [
                    'id' => $country->id,
                    'name' => $country->name,
                    'iso2' => $country->iso2,
                    'iso3' => $country->iso3,
                    'isActive' => $country->is_active,
                    'usage' => $country->scholarships_count
                        + $country->eligible_scholarships_count
                        + $country->student_profiles_count
                        + $country->mentor_profiles_count,
                ])
                ->values(),
            'levels' => StudyLevel::query()
                ->withCount('scholarships')
                ->orderBy('sort_order')
                ->orderBy('name')
                ->get()
                ->map(fn (StudyLevel $level) => [
                    'id' => $level->id,
                    'name' => $level->name,
                    'slug' => $level->slug,
                    'sortOrder' => $level->sort_order,
                    'usage' => $level->scholarships_count,
                ])
                ->values(),
            'fields' => FieldOfStudy::query()
                ->withCount('scholarships')
                ->orderBy('sort_order')
                ->orderBy('name')
                ->get()
                ->map(fn (FieldOfStudy $field) => [
                    'id' => $field->id,
                    'name' => $field->name,
                    'slug' => $field->slug,
                    'sortOrder' => $field->sort_order,
                    'usage' => $field->scholarships_count,
                ])
                ->values(),
            'expertise' => ExpertiseTag::query()
                ->withCount('mentorProfiles')
                ->orderBy('name')
                ->get()
                ->map(fn (ExpertiseTag $tag) => [
                    'id' => $tag->id,
                    'name' => $tag->name,
                    'slug' => $tag->slug,
                    'usage' => $tag->mentor_profiles_count,
                ])
                ->values(),
            'stats' => [
                'countries' => Country::query()->count(),
                'levels' => StudyLevel::query()->count(),
                'fields' => FieldOfStudy::query()->count(),
                'expertise' => ExpertiseTag::query()->count(),
            ],
        ]);
    }

    /**
     * Create a new reference record.
     */
    public function store(Request $request, string $type): RedirectResponse
    {
        $model = $this->modelForType($type);
        $data = $request->validate($this->rules($type, $model));

        $record = $model::query()->create($this->attributes($type, $data, $model));

        AdminAudit::record(
            $request->user(),
            $this->auditAction($type, 'created'),
            __('Created :type record :name.', ['type' => $this->typeLabel($type), 'name' => $record->getAttribute('name')]),
            $record,
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Reference record created.')]);

        return back();
    }

    /**
     * Update an existing reference record.
     */
    public function update(Request $request, string $type, int $id): RedirectResponse
    {
        $model = $this->modelForType($type);
        $record = $model::query()->findOrFail($id);

        $data = $request->validate($this->rules($type, $model, $record));

        $record->update($this->attributes($type, $data, $model, $record));

        AdminAudit::record(
            $request->user(),
            $this->auditAction($type, 'updated'),
            __('Updated :type record :name.', ['type' => $this->typeLabel($type), 'name' => $record->getAttribute('name')]),
            $record,
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Reference record updated.')]);

        return back();
    }

    /**
     * Remove an unused reference record.
     */
    public function destroy(Request $request, string $type, int $id): RedirectResponse
    {
        $model = $this->modelForType($type);
        $record = $model::query()->findOrFail($id);

        if ($this->usageCount($record) > 0) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('This record is still in use and cannot be deleted.'),
            ]);

            return back();
        }

        AdminAudit::record(
            $request->user(),
            $this->auditAction($type, 'deleted'),
            __('Deleted :type record :name.', ['type' => $this->typeLabel($type), 'name' => $record->getAttribute('name')]),
            $record,
        );

        $record->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Reference record deleted.')]);

        return back();
    }

    /**
     * Resolve the model class for a reference type.
     *
     * @return class-string<Model>
     */
    private function modelForType(string $type): string
    {
        return match ($type) {
            'countries' => Country::class,
            'study-levels' => StudyLevel::class,
            'fields' => FieldOfStudy::class,
            'expertise-tags' => ExpertiseTag::class,
            default => abort(404),
        };
    }

    /**
     * Build validation rules for a reference type.
     *
     * @param  class-string<Model>  $model
     * @return array<string, mixed>
     */
    private function rules(string $type, string $model, ?Model $record = null): array
    {
        $table = (new $model)->getTable();
        $ignore = $record?->getKey();

        return match ($type) {
            'countries' => [
                'name' => ['required', 'string', 'max:255', Rule::unique($table, 'name')->ignore($ignore)],
                'iso2' => ['required', 'string', 'size:2', Rule::unique($table, 'iso2')->ignore($ignore)],
                'iso3' => ['nullable', 'string', 'size:3'],
                'is_active' => ['boolean'],
            ],
            'study-levels', 'fields' => [
                'name' => ['required', 'string', 'max:255', Rule::unique($table, 'name')->ignore($ignore)],
                'slug' => ['nullable', 'string', 'max:255', Rule::unique($table, 'slug')->ignore($ignore)],
                'sort_order' => ['nullable', 'integer', 'min:0', 'max:999'],
            ],
            'expertise-tags' => [
                'name' => ['required', 'string', 'max:255', Rule::unique($table, 'name')->ignore($ignore)],
                'slug' => ['nullable', 'string', 'max:255', Rule::unique($table, 'slug')->ignore($ignore)],
            ],
            default => abort(404),
        };
    }

    /**
     * Map validated input to model attributes.
     *
     * @param  class-string<Model>  $model
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function attributes(string $type, array $data, string $model, ?Model $record = null): array
    {
        $iso3 = data_get($data, 'iso3');
        $iso3 = is_string($iso3) && $iso3 !== '' ? strtoupper($iso3) : null;

        return match ($type) {
            'countries' => [
                'name' => trim((string) $data['name']),
                'iso2' => strtoupper((string) $data['iso2']),
                'iso3' => $iso3,
                'is_active' => (bool) ($data['is_active'] ?? true),
            ],
            'study-levels', 'fields' => [
                'name' => trim((string) $data['name']),
                'slug' => $this->slug($model, $data['slug'] ?? null, (string) $data['name'], $record),
                'sort_order' => (int) ($data['sort_order'] ?? 0),
            ],
            'expertise-tags' => [
                'name' => trim((string) $data['name']),
                'slug' => $this->slug($model, $data['slug'] ?? null, (string) $data['name'], $record),
            ],
            default => [],
        };
    }

    /**
     * Generate a unique slug for a record.
     *
     * @param  class-string<Model>  $model
     */
    private function slug(string $model, ?string $provided, string $name, ?Model $record): string
    {
        $slug = Str::slug($provided !== null && $provided !== '' ? $provided : $name) ?: 'record';
        $base = $slug;
        $suffix = 2;

        $exists = function (string $candidate) use ($model, $record): bool {
            $query = $model::query()->where('slug', $candidate);

            if ($record !== null) {
                $query->whereKeyNot($record->getKey());
            }

            return $query->exists();
        };

        while ($exists($slug)) {
            $slug = $base.'-'.$suffix;
            $suffix++;
        }

        return $slug;
    }

    /**
     * Count how many platform records depend on a reference record.
     */
    private function usageCount(Model $record): int
    {
        return match (true) {
            $record instanceof Country => $record->scholarships()->withTrashed()->count()
                + $record->eligibleScholarships()->withTrashed()->count()
                + $record->studentProfiles()->count()
                + $record->mentorProfiles()->count(),
            $record instanceof StudyLevel => $record->scholarships()->withTrashed()->count(),
            $record instanceof FieldOfStudy => $record->scholarships()->withTrashed()->count(),
            $record instanceof ExpertiseTag => $record->mentorProfiles()->count(),
            default => 0,
        };
    }

    /**
     * Get a readable label for a reference type.
     */
    private function typeLabel(string $type): string
    {
        return match ($type) {
            'countries' => 'country',
            'study-levels' => 'study level',
            'fields' => 'field of study',
            'expertise-tags' => 'expertise tag',
            default => 'reference',
        };
    }

    /**
     * Build the audit action name.
     */
    private function auditAction(string $type, string $verb): string
    {
        return 'reference.'.str_replace('-', '_', $type).'.'.$verb;
    }
}
