<?php

namespace App\Http\Controllers;

use App\Enums\FundingType;
use App\Enums\ScholarshipStatus;
use App\Http\Requests\Admin\ScholarshipRequest;
use App\Models\Country;
use App\Models\FieldOfStudy;
use App\Models\Scholarship;
use App\Models\StudyLevel;
use App\Support\AdminAudit;
use App\Support\PlatformSettings;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class AdminScholarshipController extends Controller
{
    /**
     * Display the scholarship catalogue for administrators.
     */
    public function index(Request $request): Response
    {
        $filters = [
            'q' => trim((string) $request->input('q', '')),
            'status' => (string) $request->input('status', ''),
        ];

        $query = Scholarship::query()
            ->with(['hostCountry', 'studyLevels', 'fieldsOfStudy'])
            ->withCount('openReports');

        $onlyTrashed = $filters['status'] === 'deleted';

        if ($onlyTrashed) {
            $query->onlyTrashed();
        } elseif ($filters['status'] === 'recheck') {
            // Known problems first, then the listings students will act on soonest.
            $query->needsChecking()
                ->orderByRaw('case when link_problem is not null or application_url is null then 0 else 1 end')
                ->orderByDesc('open_reports_count')
                ->orderByRaw('deadline_at is null')
                ->orderBy('deadline_at')
                ->orderBy('checked_at');
        } elseif ($filters['status'] !== '' && ScholarshipStatus::tryFrom($filters['status']) !== null) {
            $query->where('status', $filters['status']);
        }

        if ($filters['q'] !== '') {
            $like = '%'.$filters['q'].'%';

            $query->where(function (Builder $query) use ($like): void {
                $query
                    ->where('title', 'like', $like)
                    ->orWhere('provider', 'like', $like)
                    ->orWhereHas('hostCountry', fn (Builder $query) => $query->where('name', 'like', $like));
            });
        }

        $scholarships = $query
            ->orderByDesc('updated_at')
            ->paginate(10)
            ->withQueryString()
            ->through(fn (Scholarship $scholarship) => [
                'id' => $scholarship->id,
                'slug' => $scholarship->slug,
                'title' => $scholarship->title,
                'provider' => $scholarship->provider,
                'country' => $scholarship->hostCountry instanceof Country
                    ? $scholarship->hostCountry->name
                    : 'Multiple countries',
                'status' => $scholarship->status->value,
                'statusLabel' => $scholarship->status->label(),
                'deadline' => $scholarship->deadline_at?->format('j M Y'),
                'deadlineAt' => $scholarship->deadline_at?->toIso8601String(),
                'updatedAt' => $scholarship->updated_at?->toIso8601String(),
                'isFeatured' => $scholarship->is_featured,
                'isTrashed' => $scholarship->trashed(),
                'applicationUrl' => $scholarship->application_url,
                'checkedAt' => $scholarship->checked_at?->toIso8601String(),
                'openReports' => $scholarship->open_reports_count,
                'checkReasons' => $scholarship->trashed() ? [] : $scholarship->checkReasons(),
            ]);

        return Inertia::render('admin-scholarships', [
            'scholarships' => $scholarships,
            'filters' => $filters,
            'statuses' => [
                ['value' => '', 'label' => 'All scholarships'],
                ['value' => 'recheck', 'label' => 'Needs checking'],
                ...collect(ScholarshipStatus::cases())
                    ->map(fn (ScholarshipStatus $status) => [
                        'value' => $status->value,
                        'label' => $status->label(),
                    ])
                    ->all(),
                ['value' => 'deleted', 'label' => 'Deleted'],
            ],
            'stats' => [
                'live' => Scholarship::query()->live()->count(),
                'createdThisMonth' => Scholarship::query()
                    ->where('created_at', '>=', now()->startOfMonth())
                    ->count(),
                'pending' => Scholarship::query()
                    ->where('status', ScholarshipStatus::Pending)
                    ->count(),
                'needsChecking' => Scholarship::query()->needsChecking()->count(),
            ],
        ]);
    }

    /**
     * Show the form for creating a scholarship.
     */
    public function create(): Response
    {
        Gate::authorize('create', Scholarship::class);

        return Inertia::render('admin-scholarships-form', [
            'scholarship' => null,
            'options' => $this->formOptions(),
        ]);
    }

    /**
     * Store a newly created scholarship.
     */
    public function store(ScholarshipRequest $request): RedirectResponse
    {
        Gate::authorize('create', Scholarship::class);

        $user = $request->user();
        $data = $request->validated();

        $scholarship = DB::transaction(function () use ($data, $user): Scholarship {
            $scholarship = Scholarship::query()->create($this->attributes($data, $user->id));

            $this->syncRelations($scholarship, $data);

            return $scholarship;
        });

        AdminAudit::record(
            $user,
            'scholarship.created',
            __('Created the scholarship :title.', ['title' => $scholarship->title]),
            $scholarship,
            ['status' => $scholarship->status->value],
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $scholarship->status === ScholarshipStatus::Pending
                ? __('Scholarship created. It goes live once it is approved.')
                : __('Scholarship created.'),
        ]);

        return to_route('admin-scholarships.index');
    }

    /**
     * Show the form for editing a scholarship.
     */
    public function edit(Scholarship $scholarship): Response
    {
        Gate::authorize('update', $scholarship);

        return Inertia::render('admin-scholarships-form', [
            'scholarship' => $this->formData($scholarship),
            'options' => $this->formOptions(),
        ]);
    }

    /**
     * Update the specified scholarship.
     */
    public function update(ScholarshipRequest $request, Scholarship $scholarship): RedirectResponse
    {
        Gate::authorize('update', $scholarship);

        $user = $request->user();
        $data = $request->validated();

        DB::transaction(function () use ($data, $scholarship, $user): void {
            $scholarship->update($this->attributes($data, $user->id, $scholarship));

            $this->syncRelations($scholarship, $data);
        });

        AdminAudit::record(
            $user,
            'scholarship.updated',
            __('Updated the scholarship :title.', ['title' => $scholarship->title]),
            $scholarship,
            ['status' => $scholarship->status->value],
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Scholarship updated.'),
        ]);

        return to_route('admin-scholarships.edit', $scholarship);
    }

    /**
     * Approve a scholarship so it becomes visible to students.
     */
    public function approve(Request $request, Scholarship $scholarship): RedirectResponse
    {
        Gate::authorize('approve', $scholarship);

        $scholarship->update([
            'status' => ScholarshipStatus::Live,
            'verified_at' => now(),
            'checked_at' => now(),
            'published_at' => now(),
            'approved_by' => $request->user()->id,
        ]);

        AdminAudit::record(
            $request->user(),
            'scholarship.approved',
            __('Approved and published :title.', ['title' => $scholarship->title]),
            $scholarship,
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Scholarship approved and published.'),
        ]);

        return back();
    }

    /**
     * Record that an administrator compared the listing with the official page.
     */
    public function check(Request $request, Scholarship $scholarship): RedirectResponse
    {
        Gate::authorize('update', $scholarship);

        // Checking includes opening the link, so an earlier link problem is cleared too.
        $scholarship->forceFill([
            'checked_at' => now(),
            'link_checked_at' => now(),
            'link_failures' => 0,
            'link_problem' => null,
        ])->save();

        AdminAudit::record(
            $request->user(),
            'scholarship.checked',
            __('Checked :title against the official page.', ['title' => $scholarship->title]),
            $scholarship,
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Marked as checked today.')]);

        return back();
    }

    /**
     * Archive a scholarship without deleting its history.
     */
    public function archive(Request $request, Scholarship $scholarship): RedirectResponse
    {
        Gate::authorize('archive', $scholarship);

        $scholarship->forceFill([
            'status' => ScholarshipStatus::Archived,
            'published_at' => null,
        ])->save();

        AdminAudit::record(
            $request->user(),
            'scholarship.archived',
            __('Archived the scholarship :title.', ['title' => $scholarship->title]),
            $scholarship,
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Scholarship archived.')]);

        return back();
    }

    /**
     * Return a scholarship to the review queue.
     */
    public function reject(Request $request, Scholarship $scholarship): RedirectResponse
    {
        Gate::authorize('update', $scholarship);

        $scholarship->forceFill([
            'status' => ScholarshipStatus::Draft,
            'verified_at' => null,
            'published_at' => null,
            'approved_by' => null,
        ])->save();

        AdminAudit::record(
            $request->user(),
            'scholarship.rejected',
            __('Sent :title back to draft.', ['title' => $scholarship->title]),
            $scholarship,
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Scholarship returned to draft.')]);

        return back();
    }

    /**
     * Toggle whether a scholarship is featured on the home page.
     */
    public function toggleFeature(Request $request, Scholarship $scholarship): RedirectResponse
    {
        Gate::authorize('feature', $scholarship);

        $scholarship->forceFill(['is_featured' => ! $scholarship->is_featured])->save();

        AdminAudit::record(
            $request->user(),
            'scholarship.featured_toggled',
            $scholarship->is_featured
                ? __('Featured :title on the home page.', ['title' => $scholarship->title])
                : __('Removed :title from the featured list.', ['title' => $scholarship->title]),
            $scholarship,
            ['is_featured' => $scholarship->is_featured],
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Scholarship updated.')]);

        return back();
    }

    /**
     * Restore a soft-deleted scholarship.
     */
    public function restore(Request $request, string $scholarship): RedirectResponse
    {
        $record = Scholarship::withTrashed()->findOrFail($scholarship);

        Gate::authorize('restore', $record);

        $record->restore();
        $record->forceFill([
            'status' => ScholarshipStatus::Draft,
            'published_at' => null,
            'verified_at' => null,
            'approved_by' => null,
        ])->save();

        AdminAudit::record(
            $request->user(),
            'scholarship.restored',
            __('Restored the scholarship :title.', ['title' => $record->title]),
            $record,
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Scholarship restored as a draft.')]);

        return to_route('admin-scholarships.edit', $record);
    }

    /**
     * Remove the specified scholarship.
     */
    public function destroy(Request $request, Scholarship $scholarship): RedirectResponse
    {
        Gate::authorize('delete', $scholarship);

        AdminAudit::record(
            $request->user(),
            'scholarship.deleted',
            __('Deleted the scholarship :title.', ['title' => $scholarship->title]),
            $scholarship,
        );

        $scholarship->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Scholarship deleted.'),
        ]);

        return to_route('admin-scholarships.index');
    }

    /**
     * Map validated input to scholarship attributes.
     *
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function attributes(array $data, int $userId, ?Scholarship $scholarship = null): array
    {
        $status = ScholarshipStatus::from((string) $data['status']);
        $isLive = $status === ScholarshipStatus::Live;
        $hostCountryId = $data['host_country_id'] ?? null;
        $applicationUrl = $data['application_url'] ?? null;

        if ($scholarship === null && $isLive && PlatformSettings::enabled('review_new_scholarships')) {
            $status = ScholarshipStatus::Pending;
            $isLive = false;
        }

        return [
            ...($scholarship === null ? ['slug' => $this->uniqueSlug((string) $data['title'])] : []),
            'title' => (string) $data['title'],
            'provider' => (string) $data['provider'],
            'summary' => $data['summary'] ?? null,
            'description' => (string) $data['description'],
            'host_country_id' => $hostCountryId === null ? null : (int) $hostCountryId,
            'funding_type' => FundingType::from((string) $data['funding_type']),
            'deadline_at' => (string) $data['deadline_at'],
            'application_url' => $applicationUrl,
            // What we knew about the old link says nothing about a new one.
            ...($scholarship?->application_url === $applicationUrl ? [] : [
                'link_checked_at' => null,
                'link_failures' => 0,
                'link_problem' => null,
            ]),
            'eligibility' => $data['eligibility'] ?? null,
            'required_documents' => $data['required_documents'] ?? [],
            'status' => $status,
            'is_featured' => (bool) ($data['is_featured'] ?? false),
            'verified_at' => $isLive ? ($scholarship->verified_at ?? now()) : null,
            'checked_at' => $isLive && $scholarship?->isLive() !== true ? now() : $scholarship?->checked_at,
            'published_at' => $isLive ? ($scholarship->published_at ?? now()) : null,
            'created_by' => $scholarship->created_by ?? $userId,
            'approved_by' => $isLive ? ($scholarship->approved_by ?? $userId) : null,
        ];
    }

    /**
     * Sync the scholarship's relationships.
     *
     * @param  array<string, mixed>  $data
     */
    private function syncRelations(Scholarship $scholarship, array $data): void
    {
        $levelIds = is_array($data['study_level_ids'] ?? null)
            ? $data['study_level_ids']
            : [];

        $fieldIds = is_array($data['field_of_study_ids'] ?? null)
            ? $data['field_of_study_ids']
            : [];

        $countryIds = is_array($data['eligible_country_ids'] ?? null)
            ? $data['eligible_country_ids']
            : [];

        $scholarship->studyLevels()->sync(
            array_map(fn ($id): int => (int) $id, $levelIds),
        );

        $scholarship->fieldsOfStudy()->sync(
            array_map(fn ($id): int => (int) $id, $fieldIds),
        );

        $scholarship->eligibleCountries()->sync(
            array_map(fn ($id): int => (int) $id, $countryIds),
        );
    }

    /**
     * Transform a scholarship into the admin form payload.
     *
     * @return array<string, mixed>
     */
    private function formData(Scholarship $scholarship): array
    {
        $scholarship->load(['studyLevels', 'fieldsOfStudy', 'eligibleCountries']);

        return [
            'id' => $scholarship->id,
            'slug' => $scholarship->slug,
            'title' => $scholarship->title,
            'provider' => $scholarship->provider,
            'summary' => $scholarship->summary ?? '',
            'description' => $scholarship->description,
            'host_country_id' => $scholarship->host_country_id === null
                ? ''
                : (string) $scholarship->host_country_id,
            'funding_type' => $scholarship->funding_type->value,
            'deadline_at' => $scholarship->deadline_at?->format('Y-m-d') ?? '',
            'application_url' => $scholarship->application_url ?? '',
            'eligibility' => $scholarship->eligibility ?? '',
            'required_documents' => implode("\n", $scholarship->required_documents ?? []),
            'status' => $scholarship->status->value,
            'is_featured' => $scholarship->is_featured,
            'checkedOn' => $scholarship->checked_at?->format('j M Y'),
            'checkReasons' => $scholarship->checkReasons(),
            'study_level_ids' => array_map('strval', $scholarship->studyLevels->pluck('id')->all()),
            'field_of_study_ids' => array_map('strval', $scholarship->fieldsOfStudy->pluck('id')->all()),
            'eligible_country_ids' => array_map('strval', $scholarship->eligibleCountries->pluck('id')->all()),
        ];
    }

    /**
     * Get the select options used by the scholarship form.
     *
     * @return array<string, array<int, array<string, string>>>
     */
    private function formOptions(): array
    {
        return [
            'countries' => Country::query()
                ->orderBy('name')
                ->get()
                ->map(fn (Country $country) => [
                    'value' => (string) $country->id,
                    'label' => $country->name,
                    'region' => $country->region ?? 'Other',
                ])
                ->all(),
            'levels' => StudyLevel::query()
                ->orderBy('sort_order')
                ->orderBy('name')
                ->get()
                ->map(fn (StudyLevel $level) => [
                    'value' => (string) $level->id,
                    'label' => $level->name,
                ])
                ->all(),
            'fields' => FieldOfStudy::query()
                ->orderBy('sort_order')
                ->orderBy('name')
                ->get()
                ->map(fn (FieldOfStudy $field) => [
                    'value' => (string) $field->id,
                    'label' => $field->name,
                ])
                ->all(),
            'fundingTypes' => collect(FundingType::cases())
                ->map(fn (FundingType $fundingType) => [
                    'value' => $fundingType->value,
                    'label' => $fundingType->label(),
                ])
                ->all(),
            'statuses' => collect(ScholarshipStatus::cases())
                ->map(fn (ScholarshipStatus $status) => [
                    'value' => $status->value,
                    'label' => $status->label(),
                ])
                ->all(),
        ];
    }

    /**
     * Generate a unique slug for a scholarship title.
     */
    private function uniqueSlug(string $title): string
    {
        $base = Str::slug($title) ?: 'scholarship';
        $slug = $base;
        $suffix = 2;

        while (Scholarship::withTrashed()->where('slug', $slug)->exists()) {
            $slug = $base.'-'.$suffix;
            $suffix++;
        }

        return $slug;
    }
}
