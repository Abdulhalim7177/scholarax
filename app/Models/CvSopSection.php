<?php

namespace App\Models;

use App\Enums\BuilderSectionType;
use Carbon\CarbonImmutable;
use Database\Factories\CvSopSectionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $document_id
 * @property string $key
 * @property BuilderSectionType $type
 * @property string $title
 * @property string|null $content
 * @property list<array<string, mixed>>|null $entries
 * @property bool $is_visible
 * @property int $sort_order
 * @property CarbonImmutable|null $completed_at
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 * @property-read CvSopDocument $document
 */
#[Fillable([
    'document_id',
    'key',
    'type',
    'title',
    'content',
    'entries',
    'is_visible',
    'sort_order',
    'completed_at',
])]
class CvSopSection extends Model
{
    /** @use HasFactory<CvSopSectionFactory> */
    use HasFactory;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'type' => BuilderSectionType::class,
            'entries' => 'array',
            'is_visible' => 'boolean',
            'sort_order' => 'integer',
            'completed_at' => 'datetime',
        ];
    }

    /**
     * Get the document that owns the section.
     *
     * @return BelongsTo<CvSopDocument, $this>
     */
    public function document(): BelongsTo
    {
        return $this->belongsTo(CvSopDocument::class, 'document_id');
    }

    /**
     * Determine whether the section has everything it needs to be printed.
     */
    public function isFilled(): bool
    {
        if ($this->type->entryName() === null) {
            return trim((string) $this->content) !== '';
        }

        return $this->entries !== null
            && $this->entries !== []
            && $this->firstGap() === null;
    }

    /**
     * Find the first required field that is empty in an entry.
     *
     * @return array{entry: string, field: string, label: string}|null
     */
    public function firstGap(): ?array
    {
        foreach ($this->entries ?? [] as $entry) {
            foreach ($this->type->fields() as $field) {
                if (($field['required'] ?? false) && trim((string) ($entry[$field['name']] ?? '')) === '') {
                    return ['entry' => (string) $entry['id'], 'field' => $field['name'], 'label' => $field['label']];
                }
            }
        }

        return null;
    }
}
