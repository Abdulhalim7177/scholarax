<?php

namespace App\Http\Controllers;

use App\Enums\BuilderLayout;
use App\Enums\BuilderTemplateType;
use App\Models\BuilderTemplate;
use App\Models\ContentBlock;
use App\Models\ImpactStat;
use App\Models\Testimonial;
use App\Support\AdminAudit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AdminContentController extends Controller
{
    /**
     * Display the public content and template library.
     */
    public function index(): Response
    {
        return Inertia::render('admin-content', [
            'testimonials' => Testimonial::query()
                ->orderBy('sort_order')
                ->orderBy('id')
                ->get()
                ->map(fn (Testimonial $testimonial) => [
                    'id' => $testimonial->id,
                    'quote' => $testimonial->quote,
                    'authorName' => $testimonial->author_name,
                    'authorDetail' => $testimonial->author_detail,
                    'initials' => $testimonial->initials,
                    'tone' => $testimonial->tone,
                    'isPublished' => $testimonial->is_published,
                    'sortOrder' => $testimonial->sort_order,
                ])
                ->values(),
            'impactStats' => ImpactStat::query()
                ->orderBy('sort_order')
                ->orderBy('id')
                ->get()
                ->map(fn (ImpactStat $stat) => [
                    'id' => $stat->id,
                    'key' => $stat->key,
                    'label' => $stat->label,
                    'value' => $stat->value,
                    'icon' => $stat->icon,
                    'isPublished' => $stat->is_published,
                    'sortOrder' => $stat->sort_order,
                ])
                ->values(),
            'contentBlocks' => ContentBlock::query()
                ->orderBy('type')
                ->orderBy('sort_order')
                ->orderBy('id')
                ->get()
                ->map(fn (ContentBlock $block) => [
                    'id' => $block->id,
                    'type' => $block->type,
                    'eyebrow' => $block->eyebrow,
                    'title' => $block->title,
                    'body' => $block->body,
                    'badge' => $block->badge,
                    'icon' => $block->icon,
                    'tone' => $block->tone,
                    'isPublished' => $block->is_published,
                    'sortOrder' => $block->sort_order,
                ])
                ->values(),
            'builderTemplates' => BuilderTemplate::query()
                ->withCount('documents')
                ->orderBy('type')
                ->orderBy('sort_order')
                ->orderBy('name')
                ->get()
                ->map(fn (BuilderTemplate $template) => [
                    'id' => $template->id,
                    'type' => $template->type->value,
                    'typeLabel' => $template->type->label(),
                    'name' => $template->name,
                    'slug' => $template->slug,
                    'description' => $template->description,
                    'accent' => $template->accent,
                    'layout' => $template->layout->value,
                    'sections' => $template->sections,
                    'isRecommended' => $template->is_recommended,
                    'isActive' => $template->is_active,
                    'sortOrder' => $template->sort_order,
                    'usage' => $template->documents_count,
                ])
                ->values(),
            'options' => [
                'tones' => [
                    ['value' => 'blue', 'label' => 'Blue'],
                    ['value' => 'teal', 'label' => 'Teal'],
                    ['value' => 'coral', 'label' => 'Coral'],
                    ['value' => 'gold', 'label' => 'Gold'],
                ],
                'blockTypes' => [
                    ['value' => 'feature', 'label' => 'Home feature'],
                    ['value' => 'process-step', 'label' => 'Process step'],
                    ['value' => 'application-step', 'label' => 'Application step'],
                ],
                'layouts' => collect(BuilderLayout::cases())
                    ->map(fn (BuilderLayout $layout) => [
                        'value' => $layout->value,
                        'label' => $layout->label(),
                        'type' => $layout->type()->value,
                    ])
                    ->all(),
                'templateTypes' => collect(BuilderTemplateType::cases())
                    ->map(fn (BuilderTemplateType $type) => [
                        'value' => $type->value,
                        'label' => $type->label(),
                    ])
                    ->all(),
                'icons' => [
                    ['value' => 'book', 'label' => 'Book'],
                    ['value' => 'users', 'label' => 'Users'],
                    ['value' => 'globe', 'label' => 'Globe'],
                    ['value' => 'sparkles', 'label' => 'Sparkles'],
                    ['value' => 'compass', 'label' => 'Compass'],
                    ['value' => 'target', 'label' => 'Target'],
                ],
            ],
            'stats' => [
                'testimonials' => Testimonial::query()->count(),
                'impactStats' => ImpactStat::query()->count(),
                'contentBlocks' => ContentBlock::query()->count(),
                'templates' => BuilderTemplate::query()->count(),
            ],
        ]);
    }

    /**
     * Create a public content record.
     */
    public function store(Request $request, string $type): RedirectResponse
    {
        $model = $this->modelForType($type);
        $data = $request->validate($this->rules($type, $model));

        $record = $model::query()->create($this->attributes($type, $data, $model));

        AdminAudit::record(
            $request->user(),
            'content.'.$this->auditType($type).'.created',
            __('Created :type content :name.', [
                'type' => $this->typeLabel($type),
                'name' => $this->displayName($record, $data),
            ]),
            $record,
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Content created.')]);

        return back();
    }

    /**
     * Update a public content record.
     */
    public function update(Request $request, string $type, int $id): RedirectResponse
    {
        $model = $this->modelForType($type);
        $record = $model::query()->findOrFail($id);

        $data = $request->validate($this->rules($type, $model, $record));

        $record->update($this->attributes($type, $data, $model, $record));

        AdminAudit::record(
            $request->user(),
            'content.'.$this->auditType($type).'.updated',
            __('Updated :type content :name.', [
                'type' => $this->typeLabel($type),
                'name' => $this->displayName($record, $data),
            ]),
            $record,
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Content updated.')]);

        return back();
    }

    /**
     * Remove a public content record.
     */
    public function destroy(Request $request, string $type, int $id): RedirectResponse
    {
        $model = $this->modelForType($type);
        $record = $model::query()->findOrFail($id);

        AdminAudit::record(
            $request->user(),
            'content.'.$this->auditType($type).'.deleted',
            __('Deleted :type content.', ['type' => $this->typeLabel($type)]),
            $record,
        );

        $record->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Content deleted.')]);

        return back();
    }

    /**
     * Toggle whether a content record is published.
     */
    public function toggle(Request $request, string $type, int $id): RedirectResponse
    {
        $model = $this->modelForType($type);
        $record = $model::query()->findOrFail($id);

        $column = $type === 'builder-templates' ? 'is_active' : 'is_published';
        $value = ! (bool) $record->getAttribute($column);

        $record->forceFill([$column => $value])->save();

        AdminAudit::record(
            $request->user(),
            'content.'.$this->auditType($type).'.visibility_toggled',
            __('Changed the visibility of :type content.', ['type' => $this->typeLabel($type)]),
            $record,
            ['visible' => $value],
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Visibility updated.')]);

        return back();
    }

    /**
     * Resolve the model class for a content type.
     *
     * @return class-string<Model>
     */
    private function modelForType(string $type): string
    {
        return match ($type) {
            'testimonials' => Testimonial::class,
            'impact-stats' => ImpactStat::class,
            'content-blocks' => ContentBlock::class,
            'builder-templates' => BuilderTemplate::class,
            default => abort(404),
        };
    }

    /**
     * Build validation rules for a content type.
     *
     * @param  class-string<Model>  $model
     * @return array<string, mixed>
     */
    private function rules(string $type, string $model, ?Model $record = null): array
    {
        $table = (new $model)->getTable();
        $ignore = $record?->getKey();

        return match ($type) {
            'testimonials' => [
                'quote' => ['required', 'string', 'max:1000'],
                'author_name' => ['required', 'string', 'max:255'],
                'author_detail' => ['nullable', 'string', 'max:255'],
                'initials' => ['nullable', 'string', 'max:4'],
                'tone' => ['required', Rule::in(['blue', 'teal', 'coral', 'gold'])],
                'is_published' => ['boolean'],
                'sort_order' => ['nullable', 'integer', 'min:0', 'max:999'],
            ],
            'impact-stats' => [
                'key' => [
                    'required',
                    'string',
                    'max:255',
                    'alpha_dash',
                    Rule::unique($table, 'key')->ignore($ignore),
                ],
                'label' => ['required', 'string', 'max:255'],
                'value' => ['required', 'integer', 'min:0'],
                'icon' => ['required', 'string', 'max:50'],
                'is_published' => ['boolean'],
                'sort_order' => ['nullable', 'integer', 'min:0', 'max:999'],
            ],
            'content-blocks' => [
                'type' => ['required', 'string', 'max:50'],
                'eyebrow' => ['nullable', 'string', 'max:255'],
                'title' => ['required', 'string', 'max:255'],
                'body' => ['nullable', 'string', 'max:1000'],
                'badge' => ['nullable', 'string', 'max:60'],
                'icon' => ['nullable', 'string', 'max:50'],
                'tone' => ['required', Rule::in(['blue', 'teal', 'coral', 'gold'])],
                'is_published' => ['boolean'],
                'sort_order' => ['nullable', 'integer', 'min:0', 'max:999'],
            ],
            'builder-templates' => [
                'type' => ['required', Rule::enum(BuilderTemplateType::class)],
                'name' => ['required', 'string', 'max:255'],
                'slug' => ['nullable', 'string', 'max:255', Rule::unique($table, 'slug')->ignore($ignore)],
                'description' => ['required', 'string', 'max:500'],
                'accent' => ['required', Rule::in(['blue', 'teal', 'coral', 'gold'])],
                'layout' => ['nullable', Rule::in(collect(BuilderLayout::cases())
                    ->filter(fn (BuilderLayout $layout): bool => $layout->type()->value === request('type'))
                    ->map->value)],
                'sections' => ['nullable', 'array'],
                'sections.*.key' => ['required_with:sections', 'string', 'max:100'],
                'sections.*.title' => ['required_with:sections', 'string', 'max:255'],
                'is_recommended' => ['boolean'],
                'is_active' => ['boolean'],
                'sort_order' => ['nullable', 'integer', 'min:0', 'max:999'],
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
        return match ($type) {
            'testimonials' => [
                'quote' => trim((string) $data['quote']),
                'author_name' => trim((string) $data['author_name']),
                'author_detail' => $this->nullable($data['author_detail'] ?? null),
                'initials' => $this->initials($data['initials'] ?? null, (string) $data['author_name']),
                'tone' => $data['tone'],
                'is_published' => (bool) ($data['is_published'] ?? true),
                'sort_order' => (int) ($data['sort_order'] ?? 0),
            ],
            'impact-stats' => [
                'key' => Str::slug((string) $data['key'], '_'),
                'label' => trim((string) $data['label']),
                'value' => (int) $data['value'],
                'icon' => $data['icon'],
                'is_published' => (bool) ($data['is_published'] ?? true),
                'sort_order' => (int) ($data['sort_order'] ?? 0),
            ],
            'content-blocks' => [
                'type' => $data['type'],
                'eyebrow' => $this->nullable($data['eyebrow'] ?? null),
                'title' => trim((string) $data['title']),
                'body' => $this->nullable($data['body'] ?? null),
                'badge' => $this->nullable($data['badge'] ?? null),
                'icon' => $this->nullable($data['icon'] ?? null),
                'tone' => $data['tone'],
                'is_published' => (bool) ($data['is_published'] ?? true),
                'sort_order' => (int) ($data['sort_order'] ?? 0),
            ],
            'builder-templates' => [
                'type' => $data['type'],
                'name' => trim((string) $data['name']),
                'slug' => $this->slug($model, $data['slug'] ?? null, (string) $data['name'], $record),
                'description' => trim((string) $data['description']),
                'accent' => $data['accent'],
                'layout' => $data['layout'] ?? BuilderLayout::defaultFor(BuilderTemplateType::from($data['type'])),
                'sections' => array_values($data['sections'] ?? []),
                'is_recommended' => (bool) ($data['is_recommended'] ?? false),
                'is_active' => (bool) ($data['is_active'] ?? true),
                'sort_order' => (int) ($data['sort_order'] ?? 0),
            ],
            default => [],
        };
    }

    /**
     * Generate a unique slug for a template.
     *
     * @param  class-string<Model>  $model
     */
    private function slug(string $model, ?string $provided, string $name, ?Model $record): string
    {
        $slug = Str::slug($provided !== null && $provided !== '' ? $provided : $name) ?: 'template';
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
     * Derive initials from a display name.
     */
    private function initials(?string $provided, string $name): string
    {
        if ($provided !== null && trim($provided) !== '') {
            return Str::upper(Str::limit(trim($provided), 4, ''));
        }

        return Str::upper(Str::substr(Str::slug($name, ' '), 0, 2)) ?: 'SC';
    }

    /**
     * Normalise optional strings.
     */
    private function nullable(mixed $value): ?string
    {
        if ($value === null || trim((string) $value) === '') {
            return null;
        }

        return trim((string) $value);
    }

    /**
     * Get a display name for audit messages.
     *
     * @param  array<string, mixed>  $data
     */
    private function displayName(Model $record, array $data): string
    {
        return (string) (
            $record->getAttribute('title')
            ?? $record->getAttribute('name')
            ?? $record->getAttribute('author_name')
            ?? $data['label']
            ?? $data['key']
            ?? 'content'
        );
    }

    /**
     * Get a readable label for a content type.
     */
    private function typeLabel(string $type): string
    {
        return match ($type) {
            'testimonials' => 'testimonial',
            'impact-stats' => 'impact stat',
            'content-blocks' => 'content block',
            'builder-templates' => 'builder template',
            default => 'content',
        };
    }

    /**
     * Build the audit action suffix.
     */
    private function auditType(string $type): string
    {
        return str_replace('-', '_', $type);
    }
}
