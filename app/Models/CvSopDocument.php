<?php

namespace App\Models;

use App\Enums\BuilderLayout;
use App\Enums\BuilderTemplateType;
use App\Enums\CvSopDocumentStatus;
use Carbon\CarbonImmutable;
use Database\Factories\CvSopDocumentFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property int $user_id
 * @property BuilderTemplateType $type
 * @property string $title
 * @property int|null $builder_template_id
 * @property array<string, mixed>|null $details
 * @property array<string, mixed>|null $settings
 * @property bool $is_default
 * @property string|null $photo_path
 * @property int $revision
 * @property string|null $last_save_id
 * @property CvSopDocumentStatus $status
 * @property CarbonImmutable|null $last_saved_at
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 * @property-read User $user
 * @property-read BuilderTemplate|null $template
 * @property-read Collection<int, CvSopSection> $sections
 * @property-read Collection<int, ApplicationDocument> $applicationDocuments
 */
#[Fillable([
    'user_id',
    'type',
    'title',
    'builder_template_id',
    'details',
    'settings',
    'is_default',
    'photo_path',
    'revision',
    'last_save_id',
    'status',
    'last_saved_at',
])]
class CvSopDocument extends Model
{
    /** @use HasFactory<CvSopDocumentFactory> */
    use HasFactory;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'type' => BuilderTemplateType::class,
            'status' => CvSopDocumentStatus::class,
            'details' => 'array',
            'settings' => 'array',
            'is_default' => 'boolean',
            'revision' => 'integer',
            'last_saved_at' => 'datetime',
        ];
    }

    /**
     * Get the student who owns the document.
     *
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the template the document was created from.
     *
     * @return BelongsTo<BuilderTemplate, $this>
     */
    public function template(): BelongsTo
    {
        return $this->belongsTo(BuilderTemplate::class, 'builder_template_id');
    }

    /**
     * Get the editable sections of the document.
     *
     * @return HasMany<CvSopSection, $this>
     */
    public function sections(): HasMany
    {
        return $this->hasMany(CvSopSection::class, 'document_id')
            ->orderBy('sort_order')
            ->orderBy('id');
    }

    /**
     * Get the application documents created from this builder document.
     *
     * @return HasMany<ApplicationDocument, $this>
     */
    public function applicationDocuments(): HasMany
    {
        return $this->hasMany(ApplicationDocument::class, 'builder_document_id')
            ->whereHas('application');
    }

    /**
     * Get the page design the document is printed in.
     */
    public function layout(): BuilderLayout
    {
        return $this->template->layout ?? BuilderLayout::defaultFor($this->type);
    }

    /**
     * Determine whether the document belongs to the given user.
     */
    public function isOwnedBy(User $user): bool
    {
        return $this->user_id === $user->id;
    }

    /**
     * Determine whether the photograph is printed on the document.
     */
    public function showsPhoto(): bool
    {
        return $this->photo_path !== null && ($this->details['show_photo'] ?? true) !== false;
    }
}
