<?php

namespace App\Support;

use App\Enums\BuilderLayout;
use App\Enums\BuilderSectionType;
use App\Enums\BuilderTemplateType;
use App\Models\Application;
use App\Models\ApplicationDocument;
use App\Models\BuilderTemplate;
use App\Models\CvSopDocument;
use App\Models\CvSopSection;
use App\Models\User;

final class BuilderData
{
    /**
     * Relations every document payload needs.
     */
    private const RELATIONS = ['user', 'sections', 'template', 'applicationDocuments.application.scholarship'];

    /**
     * Build the list of the student's documents of one kind.
     *
     * @return array<string, mixed>
     */
    public static function library(User $user, BuilderTemplateType $type): array
    {
        return [
            'mode' => $type->value,
            'documents' => $user->cvSopDocuments()
                ->where('type', $type)
                ->with(self::RELATIONS)
                ->orderByDesc('is_default')
                ->orderByDesc('last_saved_at')
                ->orderByDesc('id')
                ->get()
                ->map(fn (CvSopDocument $document) => self::summary($document))
                ->all(),
            'templates' => self::templates($type),
            'applications' => self::applications($user),
            ...self::catalogue($type),
        ];
    }

    /**
     * Build the editor for one document.
     *
     * @return array<string, mixed>
     */
    public static function editor(CvSopDocument $document): array
    {
        $document->loadMissing(self::RELATIONS);
        $other = $document->type === BuilderTemplateType::Cv ? BuilderTemplateType::Sop : BuilderTemplateType::Cv;

        return [
            'document' => self::document($document),
            'templates' => self::templates($document->type, $document->template),
            'applications' => self::applications($document->user),
            // Where the mode switch leads: the default document of the other kind.
            'otherDocumentId' => $document->user->cvSopDocuments()
                ->where('type', $other)
                ->orderByDesc('is_default')
                ->orderByDesc('last_saved_at')
                ->value('id'),
            ...self::catalogue($document->type),
        ];
    }

    /**
     * Transform a document into a list item.
     *
     * @return array<string, mixed>
     */
    public static function summary(CvSopDocument $document): array
    {
        return [
            'id' => $document->id,
            'type' => $document->type->value,
            'title' => $document->title,
            'isDefault' => $document->is_default,
            'status' => $document->status->value,
            'statusLabel' => $document->status->label(),
            'templateName' => $document->template->name ?? $document->layout()->label(),
            'revision' => $document->revision,
            'lastSavedAt' => $document->last_saved_at?->toIso8601String(),
            'progress' => BuilderProgress::for($document),
            'attachments' => $document->applicationDocuments
                ->map(fn (ApplicationDocument $attached) => [
                    'id' => $attached->id,
                    'applicationId' => $attached->application_id,
                    'applicationTitle' => $attached->application->scholarship->title,
                    'statusLabel' => $attached->status->label(),
                ])
                ->values()
                ->all(),
        ];
    }

    /**
     * Transform a document and everything in it.
     *
     * @return array<string, mixed>
     */
    public static function document(CvSopDocument $document): array
    {
        $document->loadMissing(self::RELATIONS);

        return [
            ...self::summary($document),
            'ownerName' => $document->user->name,
            'templateId' => $document->builder_template_id,
            'design' => self::design($document->layout(), $document->template->accent ?? 'blue'),
            // Empty lists would reach the browser as [] instead of {}.
            'details' => (object) ($document->details ?? []),
            'settings' => (object) ($document->settings ?? []),
            'photoUrl' => $document->photo_path === null
                ? null
                : route('builder-documents.photo', [$document, 'v' => substr(md5($document->photo_path), 0, 8)], false),
            'sections' => $document->sections
                ->map(fn (CvSopSection $section) => [
                    'key' => $section->key,
                    'type' => $section->type->value,
                    'title' => $section->title,
                    'content' => $section->content ?? '',
                    'entries' => $section->entries ?? [],
                    'isVisible' => $section->is_visible,
                ])
                ->values()
                ->all(),
        ];
    }

    /**
     * Describe a page design to the browser.
     *
     * @return array<string, mixed>
     */
    public static function design(BuilderLayout $layout, string $accent): array
    {
        return [
            'layout' => $layout->value,
            'supportsColumns' => $layout->supportsColumns(),
            'supportsHeadings' => $layout->supportsHeadings(),
            'defaults' => [
                ...$layout->defaults(),
                'accentColor' => match ($accent) {
                    'teal' => '#0f6b5c',
                    'coral' => '#a03a28',
                    'gold' => '#7a5200',
                    default => '#1d4e9e',
                },
            ],
        ];
    }

    /**
     * List the templates a student can choose from.
     *
     * @return list<array<string, mixed>>
     */
    private static function templates(BuilderTemplateType $type, ?BuilderTemplate $current = null): array
    {
        return array_values(BuilderTemplate::query()
            ->forType($type)
            // A withdrawn template stays available to documents already using it.
            ->where(fn ($query) => $query->where('is_active', true)->orWhere('id', $current?->id))
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->map(fn (BuilderTemplate $template) => [
                'id' => $template->id,
                'name' => $template->name,
                'description' => $template->description,
                'recommended' => $template->is_recommended,
                'sectionKeys' => array_column($template->sectionDefinitions(), 'key'),
                'design' => self::design($template->layout, $template->accent),
            ])
            ->all());
    }

    /**
     * Describe the sections, fields and styling choices of a kind of document.
     *
     * @return array<string, mixed>
     */
    private static function catalogue(BuilderTemplateType $type): array
    {
        return [
            'detailFields' => array_map(self::field(...), $type->detailFields()),
            'sectionTypes' => collect(BuilderSectionType::for($type))
                ->map(fn (BuilderSectionType $section) => [
                    'value' => $section->value,
                    'title' => $section->title(),
                    'entryName' => $section->entryName(),
                    'fields' => array_map(self::field(...), $section->fields()),
                    'tips' => $section->tips(),
                ])
                ->all(),
            'styleOptions' => [
                'fonts' => self::options(BuilderLayout::FONTS),
                'headingStyles' => self::options(BuilderLayout::HEADING_STYLES),
                'margins' => self::options(BuilderLayout::MARGINS),
                'minFontSize' => BuilderLayout::MIN_FONT_SIZE,
                'maxFontSize' => BuilderLayout::MAX_FONT_SIZE,
            ],
        ];
    }

    /**
     * Fill in the optional parts of a field description.
     *
     * @param  array{name: string, label: string, kind: string, required?: bool, help?: string, options?: array<string, string>}  $field
     * @return array<string, mixed>
     */
    private static function field(array $field): array
    {
        return [
            'name' => $field['name'],
            'label' => $field['label'],
            'kind' => $field['kind'],
            'required' => $field['required'] ?? false,
            'help' => $field['help'] ?? null,
            'options' => self::options($field['options'] ?? []),
        ];
    }

    /**
     * Turn a value-to-label map into select options.
     *
     * @param  array<string, string>  $options
     * @return list<array{value: string, label: string}>
     */
    private static function options(array $options): array
    {
        return array_map(
            fn (string $value, string $label): array => ['value' => $value, 'label' => $label],
            array_keys($options),
            array_values($options),
        );
    }

    /**
     * List the student's applications and the builder documents on them.
     *
     * @return list<array<string, mixed>>
     */
    private static function applications(User $user): array
    {
        return array_values($user->applications()
            ->with(['scholarship', 'documents'])
            ->orderByDesc('updated_at')
            ->get()
            ->map(fn (Application $application) => [
                'id' => $application->id,
                'title' => $application->scholarship->title,
                'deadline' => $application->deadline_at?->format('j M Y'),
                'documents' => $application->documents
                    ->filter(fn (ApplicationDocument $document) => $document->builder_document_id !== null)
                    ->map(fn (ApplicationDocument $document) => [
                        'id' => $document->id,
                        'type' => $document->type->value,
                        'title' => $document->title,
                        'builderDocumentId' => $document->builder_document_id,
                        'statusLabel' => $document->status->label(),
                    ])
                    ->values(),
            ])
            ->all());
    }
}
