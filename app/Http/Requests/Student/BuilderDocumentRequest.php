<?php

namespace App\Http\Requests\Student;

use App\Enums\BuilderLayout;
use App\Enums\BuilderSectionType;
use App\Models\CvSopDocument;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Validates one save of a document, which holds only the parts that changed.
 *
 * Drafts save while someone is typing, so empty and half-finished values are
 * accepted here. The editor and the progress score point out what is missing.
 */
class BuilderDocumentRequest extends FormRequest
{
    private const TEXT_LENGTHS = ['prose' => 5000, 'bullets' => 5000, 'url' => 2048];

    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->document());
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $document = $this->document();
        $types = BuilderSectionType::for($document->type);

        return [
            'revision' => ['required', 'integer', 'min:0'],
            'save_id' => ['required', 'string', 'max:40'],
            'autosave' => ['boolean'],
            'title' => ['sometimes', 'required', 'string', 'max:120'],
            'builder_template_id' => [
                'sometimes',
                'required',
                'integer',
                Rule::exists('builder_templates', 'id')->where('type', $document->type->value),
            ],
            'details' => ['sometimes', 'array'],
            ...$this->fieldRules('details', $document->type->detailFields()),
            'details.show_photo' => ['boolean'],
            'settings' => ['sometimes', 'array'],
            'settings.font' => ['nullable', Rule::in(array_keys(BuilderLayout::FONTS))],
            'settings.fontSize' => ['nullable', 'numeric', 'min:'.BuilderLayout::MIN_FONT_SIZE, 'max:'.BuilderLayout::MAX_FONT_SIZE],
            'settings.textColor' => ['nullable', $this->readableColour(...)],
            'settings.accentColor' => ['nullable', $this->readableColour(...)],
            'settings.headingStyle' => ['nullable', Rule::in(array_keys(BuilderLayout::HEADING_STYLES))],
            'settings.columns' => ['nullable', 'integer', 'in:1,2'],
            'settings.margins' => ['nullable', Rule::in(array_keys(BuilderLayout::MARGINS))],
            'settings.lineSpacing' => ['nullable', 'numeric', 'min:1.15', 'max:2'],
            'settings.showHeadings' => ['nullable', 'boolean'],
            // Names every section in its new order. Sections left out are removed.
            'order' => ['sometimes', 'array', 'max:30'],
            'order.*' => ['required', 'string', 'max:60', 'distinct'],
            'sections' => ['sometimes', 'array', 'max:30'],
            'sections.*' => ['array'],
            'sections.*.key' => ['required', 'string', 'max:60', 'regex:/^[a-z0-9][a-z0-9-]*$/', 'distinct'],
            'sections.*.type' => ['required', Rule::in(array_column($types, 'value'))],
            'sections.*.title' => ['required', 'string', 'max:120'],
            'sections.*.content' => ['nullable', 'string', 'max:50000'],
            'sections.*.isVisible' => ['required', 'boolean'],
            'sections.*.entries' => ['present', 'array', 'max:60'],
            ...$this->entryRules(),
        ];
    }

    /**
     * Get the document being saved.
     */
    private function document(): CvSopDocument
    {
        $document = $this->route('document');
        abort_unless($document instanceof CvSopDocument, 404);

        return $document;
    }

    /**
     * Build the rules for the entries of each submitted section.
     *
     * @return array<string, array<mixed>>
     */
    private function entryRules(): array
    {
        $rules = [];
        $sections = $this->input('sections');

        foreach (is_array($sections) ? array_slice($sections, 0, 30, true) : [] as $index => $section) {
            $value = is_array($section) ? ($section['type'] ?? null) : null;
            $type = is_string($value) ? BuilderSectionType::tryFrom($value) : null;

            if ($type === null || $type->entryName() === null) {
                $rules["sections.{$index}.entries"] = ['present', 'array', 'max:0'];

                continue;
            }

            $rules["sections.{$index}.entries.*"] = ['array'];
            $rules["sections.{$index}.entries.*.id"] = ['required', 'string', 'max:40', 'distinct'];
            $rules = [...$rules, ...$this->fieldRules("sections.{$index}.entries.*", $type->fields())];
        }

        return $rules;
    }

    /**
     * Build the rules for a list of fields.
     *
     * @param  list<array{name: string, label: string, kind: string, required?: bool, help?: string, options?: array<string, string>}>  $fields
     * @return array<string, array<mixed>>
     */
    private function fieldRules(string $prefix, array $fields): array
    {
        $rules = [];

        foreach ($fields as $field) {
            $rules["{$prefix}.{$field['name']}"] = match ($field['kind']) {
                'flag' => ['nullable', 'boolean'],
                'month' => ['nullable', 'string', 'regex:/^\d{4}(-(0[1-9]|1[0-2]))?$/'],
                'number' => ['nullable', 'integer', 'min:1', 'max:20000'],
                'select' => ['nullable', Rule::in(array_keys($field['options'] ?? []))],
                'url' => ['nullable', 'string', 'max:2048', $this->webAddress(...)],
                default => ['nullable', 'string', 'max:'.(self::TEXT_LENGTHS[$field['kind']] ?? 255)],
            };
        }

        return $rules;
    }

    /**
     * Refuse links that would run something instead of opening a page.
     */
    private function webAddress(string $attribute, mixed $value, Closure $fail): void
    {
        if (preg_match('/^\s*([a-z][a-z0-9+.-]*):(?!\d)/i', (string) $value, $match) === 1
            && ! in_array(strtolower($match[1]), ['http', 'https'], true)) {
            $fail(__('Links must start with http:// or https://.'));
        }
    }

    /**
     * Refuse colours that would be hard to read on white paper.
     */
    private function readableColour(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value) || preg_match('/^#[0-9a-f]{6}$/i', $value) !== 1) {
            $fail(__('Choose a valid colour.'));

            return;
        }

        [$red, $green, $blue] = array_map(function (string $pair): float {
            $channel = hexdec($pair) / 255;

            return $channel <= 0.04045 ? $channel / 12.92 : (($channel + 0.055) / 1.055) ** 2.4;
        }, str_split(substr($value, 1), 2));

        // The WCAG contrast ratio against white.
        if (1.05 / (0.2126 * $red + 0.7152 * $green + 0.0722 * $blue + 0.05) < 4.5) {
            $fail(__('That colour is too light to read. Choose a darker one.'));
        }
    }
}
