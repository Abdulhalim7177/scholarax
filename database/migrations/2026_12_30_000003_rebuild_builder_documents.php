<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('builder_templates', function (Blueprint $table): void {
            $table->string('layout')->default('classic');
        });

        Schema::table('cv_sop_documents', function (Blueprint $table): void {
            $table->json('details')->nullable();
            $table->json('settings')->nullable();
            $table->boolean('is_default')->default(false);
            $table->string('photo_path')->nullable();
            $table->unsignedInteger('revision')->default(0);
            $table->string('last_save_id', 40)->nullable();
            // Added first, because the foreign key needs an index at all times.
            $table->index(['user_id', 'type', 'is_default']);

            if (Schema::hasIndex('cv_sop_documents', ['user_id', 'type'], 'unique')) {
                $table->dropUnique(['user_id', 'type']);
            } else {
                // Left behind when this migration was rolled back.
                $table->dropIndex(['user_id']);
            }
        });

        Schema::table('cv_sop_sections', function (Blueprint $table): void {
            $table->string('type')->default('custom');
            $table->json('entries')->nullable();
            $table->boolean('is_visible')->default(true);
        });

        Schema::table('document_reviews', function (Blueprint $table): void {
            $table->unsignedBigInteger('builder_document_id')->nullable();
        });

        DB::table('document_reviews')->update([
            'builder_document_id' => DB::table('application_documents')
                ->select('builder_document_id')
                ->whereColumn('application_documents.id', 'document_reviews.application_document_id'),
        ]);

        $this->updateTemplates();
        $this->convertDocuments();

        Schema::table('cv_sop_documents', function (Blueprint $table): void {
            $table->dropColumn(['headline', 'summary']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('cv_sop_documents', function (Blueprint $table): void {
            $table->string('headline')->nullable();
            $table->text('summary')->nullable();
        });

        DB::table('cv_sop_documents')->orderBy('id')->each(function (object $document): void {
            $details = json_decode((string) $document->details, true) ?? [];

            DB::table('cv_sop_documents')->where('id', $document->id)->update([
                'headline' => $details['professional_title'] ?? $details['heading'] ?? null,
                'summary' => $details['application_notes'] ?? null,
            ]);
        });

        // Students may now own several documents of a type, so the old rule
        // that allowed only one is not restored.
        Schema::table('cv_sop_documents', function (Blueprint $table): void {
            $table->index('user_id');
            $table->dropIndex(['user_id', 'type', 'is_default']);
            $table->dropColumn(['details', 'settings', 'is_default', 'photo_path', 'revision', 'last_save_id']);
        });

        Schema::table('document_reviews', function (Blueprint $table): void {
            $table->dropColumn('builder_document_id');
        });

        Schema::table('cv_sop_sections', function (Blueprint $table): void {
            $table->dropColumn(['type', 'entries', 'is_visible']);
        });

        Schema::table('builder_templates', function (Blueprint $table): void {
            $table->dropColumn('layout');
        });
    }

    /**
     * Turn the three CV templates into four real designs and keep the statement ones.
     */
    private function updateTemplates(): void
    {
        DB::table('builder_templates')->where('type', 'sop')->update(['layout' => 'story']);

        $titles = [
            'summary' => 'Professional summary',
            'experience' => 'Work experience',
            'education' => 'Education',
            'research' => 'Research experience',
            'projects' => 'Projects',
            'publications' => 'Publications and manuscripts',
            'awards' => 'Scholarships and awards',
            'leadership' => 'Leadership and volunteering',
            'skills' => 'Technical skills',
            'languages' => 'Languages',
            'references' => 'References',
            'introduction' => 'Introduction',
            'academic-journey' => 'Academic journey',
            'research-interests' => 'Research interests and experience',
            'why-programme' => 'Why this programme and university',
            'future-goals' => 'Future goals and expected impact',
            'conclusion' => 'Conclusion',
        ];
        $statement = ['introduction', 'academic-journey', 'research-interests', 'why-programme', 'future-goals', 'conclusion'];

        // Former slug, type, layout, name, description, accent, recommended, sections.
        $templates = [
            ['minimal-classic', 'cv', 'classic', 'Classic', 'A formal serif layout with ruled headings. Safe for any application.', 'gold', true, ['summary', 'education', 'experience', 'skills', 'languages', 'references']],
            ['academic-modern', 'cv', 'modern', 'Modern', 'Clean type and an optional side column for contact details and skills.', 'teal', false, ['summary', 'experience', 'education', 'projects', 'skills', 'languages']],
            ['academic', 'cv', 'academic', 'Academic', 'Puts education, research and publications first. For postgraduate and research places.', 'blue', false, ['education', 'research', 'publications', 'awards', 'skills', 'languages', 'references']],
            ['scholarship-focus', 'cv', 'scholarship', 'Scholarship', 'Leads with achievements, awards and leadership for funding panels.', 'coral', false, ['summary', 'education', 'awards', 'leadership', 'experience', 'skills', 'languages']],
            ['story-led-statement', 'sop', 'story', 'Story-led statement', 'Generous spacing and a book-like serif for a personal narrative.', 'blue', true, $statement],
            ['research-forward', 'sop', 'research', 'Research forward', 'An academic layout that can show your section headings.', 'teal', false, $statement],
            ['career-and-impact', 'sop', 'career', 'Career and impact', 'A crisp, modern letter layout for professional programmes.', 'coral', false, $statement],
        ];
        $order = ['cv' => 0, 'sop' => 0];

        foreach ($templates as [$oldSlug, $type, $layout, $name, $description, $accent, $recommended, $sections]) {
            $values = [
                'type' => $type,
                'layout' => $layout,
                'name' => $name,
                'description' => $description,
                'accent' => $accent,
                'is_recommended' => $recommended,
                'is_active' => true,
                'sort_order' => $order[$type]++,
                'sections' => json_encode(array_map(
                    fn (string $key): array => ['key' => $key, 'title' => $titles[$key]],
                    $sections,
                )),
                'updated_at' => now(),
            ];
            $slug = $type === 'cv' ? $layout : $oldSlug;
            $updated = DB::table('builder_templates')
                ->whereIn('slug', [$oldSlug, $slug])
                ->update([...$values, 'slug' => $slug]);

            if ($updated === 0) {
                DB::table('builder_templates')->insert([...$values, 'slug' => $slug, 'created_at' => now()]);
            }
        }
    }

    /**
     * Carry the text of existing drafts over to the new structure.
     */
    private function convertDocuments(): void
    {
        DB::table('cv_sop_documents')->orderBy('id')->each(function (object $document): void {
            $isCv = $document->type === 'cv';

            DB::table('cv_sop_documents')->where('id', $document->id)->update([
                'is_default' => true,
                'details' => json_encode(array_filter($isCv
                    ? ['professional_title' => $document->headline]
                    : ['heading' => $document->headline, 'application_notes' => $document->summary])),
            ]);

            $isCv ? $this->convertCv($document->id, (string) $document->summary) : $this->convertStatement($document->id);
        });
    }

    /**
     * Move free text into the matching CV section, as the description of one entry.
     */
    private function convertCv(int $documentId, string $introduction): void
    {
        $sections = DB::table('cv_sop_sections')->where('document_id', $documentId)->get()->keyBy('key');
        $profile = $sections->get('profile');
        $summary = implode("\n\n", array_filter([trim($introduction), trim((string) $profile?->content)]));

        if ($profile !== null) {
            DB::table('cv_sop_sections')->where('id', $profile->id)->update([
                'key' => 'summary',
                'type' => 'summary',
                'title' => 'Professional summary',
                'content' => $summary === '' ? null : $summary,
            ]);
        } elseif ($summary !== '') {
            DB::table('cv_sop_sections')->insert([
                'document_id' => $documentId,
                'key' => 'summary',
                'type' => 'summary',
                'title' => 'Professional summary',
                'content' => $summary,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        foreach (['education' => 'description', 'experience' => 'responsibilities', 'skills' => 'name'] as $key => $field) {
            $section = $sections->get($key);

            if ($section === null) {
                continue;
            }

            $text = trim((string) $section->content);
            // Skills were usually typed as one line with separators.
            $values = match (true) {
                $text === '' => [],
                $key === 'skills' => array_filter(array_map(trim(...), preg_split('/[·•,;\n]+/u', $text) ?: [])),
                default => [$text],
            };

            DB::table('cv_sop_sections')->where('id', $section->id)->update([
                'type' => $key,
                'content' => null,
                'entries' => json_encode(array_values(array_map(
                    fn (string $value): array => ['id' => (string) Str::uuid(), $field => $value],
                    $values,
                ))),
            ]);
        }
    }

    /**
     * Rename the default statement sections and keep their text.
     */
    private function convertStatement(int $documentId): void
    {
        $sections = DB::table('cv_sop_sections')->where('document_id', $documentId);
        (clone $sections)->update(['type' => 'narrative']);

        foreach ([
            'opening-story' => ['introduction', 'Introduction'],
            'why-this-program' => ['why-programme', 'Why this programme and university'],
            'future-impact' => ['future-goals', 'Future goals and expected impact'],
        ] as $old => [$key, $title]) {
            (clone $sections)->where('key', $old)->update(['key' => $key, 'title' => $title]);
        }
    }
};
