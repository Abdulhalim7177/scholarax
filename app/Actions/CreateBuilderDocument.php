<?php

namespace App\Actions;

use App\Enums\BuilderSectionType;
use App\Enums\BuilderTemplateType;
use App\Models\BuilderTemplate;
use App\Models\CvSopDocument;
use App\Models\Education;
use App\Models\User;
use App\Models\WorkExperience;
use App\Support\BuilderProgress;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CreateBuilderDocument
{
    /**
     * Start a document with the sections its template suggests.
     */
    public function handle(
        User $user,
        BuilderTemplateType $type,
        ?BuilderTemplate $template = null,
        ?string $title = null,
        bool $useProfile = false,
    ): CvSopDocument {
        $template ??= BuilderTemplate::query()
            ->active()
            ->forType($type)
            ->orderByDesc('is_recommended')
            ->orderBy('sort_order')
            ->first();

        return DB::transaction(function () use ($user, $type, $template, $title, $useProfile): CvSopDocument {
            $document = $user->cvSopDocuments()->create([
                'type' => $type,
                'title' => $title ?? $type->defaultTitle(),
                'builder_template_id' => $template?->id,
                'details' => $useProfile && $type === BuilderTemplateType::Cv ? $this->profileDetails($user) : [],
                'settings' => [],
                'is_default' => ! $user->cvSopDocuments()->where('type', $type)->where('is_default', true)->exists(),
                'last_saved_at' => CarbonImmutable::now(),
            ]);

            foreach ($this->sections($type, $template) as $order => $section) {
                $document->sections()->create([
                    ...$section,
                    'sort_order' => $order,
                    'entries' => $useProfile ? $this->profileEntries($user, $section['type']) : [],
                ]);
            }

            $document->load('sections')->update(['status' => BuilderProgress::status($document)]);

            return $document;
        });
    }

    /**
     * Get the sections a new document starts with.
     *
     * @return list<array{key: string, type: BuilderSectionType, title: string}>
     */
    private function sections(BuilderTemplateType $type, ?BuilderTemplate $template): array
    {
        $definitions = $template?->sectionDefinitions() ?? [];

        if ($definitions === []) {
            $definitions = $type === BuilderTemplateType::Sop
                ? [['key' => 'introduction', 'title' => 'Introduction']]
                : array_map(
                    fn (BuilderSectionType $section): array => ['key' => $section->value, 'title' => $section->title()],
                    [BuilderSectionType::Summary, BuilderSectionType::Education, BuilderSectionType::Experience],
                );
        }

        return array_values(collect($definitions)
            ->unique('key')
            ->map(fn (array $definition): array => [
                'key' => $definition['key'],
                'title' => $definition['title'],
                'type' => $type === BuilderTemplateType::Sop
                    ? BuilderSectionType::Narrative
                    // An administrator may add headings of their own to a template.
                    : BuilderSectionType::tryFrom($definition['key']) ?? BuilderSectionType::Custom,
            ])
            ->all());
    }

    /**
     * Copy contact details from the student's profile.
     *
     * @return array<string, string>
     */
    private function profileDetails(User $user): array
    {
        $profile = $user->studentProfile;

        return array_filter([
            'email' => $user->email,
            'professional_title' => $profile?->headline,
            'location' => implode(', ', array_filter([$profile?->city, $profile?->country?->name])),
            'linkedin_url' => $profile?->linkedin_url,
            'website_url' => $profile?->website_url,
        ]);
    }

    /**
     * Copy education and work history from the student's profile.
     *
     * @return list<array<string, mixed>>
     */
    private function profileEntries(User $user, BuilderSectionType $type): array
    {
        $entries = match ($type) {
            BuilderSectionType::Education => $user->educations()->orderByDesc('started_at')->get()
                ->map(fn (Education $education): array => [
                    'degree' => $education->degree,
                    'field' => $education->field,
                    'institution' => $education->institution,
                    'grade' => $education->grade,
                    'start' => $education->started_at?->format('Y-m'),
                    'end' => $education->is_current ? null : $education->ended_at?->format('Y-m'),
                    'current' => $education->is_current,
                ])->all(),
            BuilderSectionType::Experience => $user->workExperiences()->orderByDesc('started_at')->get()
                ->map(fn (WorkExperience $job): array => [
                    'role' => $job->role,
                    'organisation' => $job->organization,
                    'responsibilities' => $job->description,
                    'start' => $job->started_at?->format('Y-m'),
                    'end' => $job->is_current ? null : $job->ended_at?->format('Y-m'),
                    'current' => $job->is_current,
                ])->all(),
            default => [],
        };

        return array_values(array_map(
            fn (array $entry): array => ['id' => (string) Str::uuid(), ...array_filter($entry)],
            $entries,
        ));
    }
}
