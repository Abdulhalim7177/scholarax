<?php

use App\Enums\ApplicationDocumentStatus;
use App\Enums\ApplicationDocumentType;
use App\Enums\BuilderTemplateType;
use App\Enums\DocumentReviewStatus;
use App\Enums\MentorshipStatus;
use App\Models\Application;
use App\Models\ApplicationDocument;
use App\Models\BuilderTemplate;
use App\Models\Country;
use App\Models\CvSopDocument;
use App\Models\DocumentReview;
use App\Models\Mentorship;
use App\Models\User;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * Create a document through the page, as a student would.
 *
 * @param  array<string, mixed>  $data
 */
function newBuilderDocument(User $student, string $type = 'cv', array $data = []): CvSopDocument
{
    test()->actingAs($student)
        ->post(route('builder-documents.store'), ['type' => $type, ...$data])
        ->assertSessionHasNoErrors()
        ->assertRedirect();

    return $student->cvSopDocuments()->latest('id')->firstOrFail();
}

/**
 * Save changes to a document at its current revision.
 *
 * @param  array<string, mixed>  $changes
 */
function saveBuilderDocument(CvSopDocument $document, array $changes): TestResponse
{
    return test()->patchJson(route('builder-documents.update', $document), [
        'revision' => $document->refresh()->revision,
        'save_id' => (string) Str::uuid(),
        'autosave' => true,
        ...$changes,
    ]);
}

/**
 * Describe a section the way the editor sends it.
 *
 * @param  array<string, mixed>  $values
 * @return array<string, mixed>
 */
function builderSection(string $type, array $values = []): array
{
    return [
        'key' => $type,
        'type' => $type,
        'title' => ucfirst($type),
        'content' => '',
        'entries' => [],
        'isVisible' => true,
        ...$values,
    ];
}

test('guests cannot view the builder', function () {
    $this->get(route('cv-sop-builder'))->assertRedirect(route('login'));
});

test('a student keeps several independent CVs and statements', function () {
    $student = User::factory()->create();
    $first = newBuilderDocument($student, 'cv', ['title' => 'Research CV']);
    $second = newBuilderDocument($student, 'cv', ['title' => 'Work CV']);
    newBuilderDocument($student, 'sop', ['title' => 'Edinburgh statement']);
    newBuilderDocument($student, 'sop', ['title' => 'Leeds statement']);

    saveBuilderDocument($first, ['details' => ['professional_title' => 'Researcher']])->assertOk();

    expect($first->refresh()->details['professional_title'])->toBe('Researcher')
        ->and($second->refresh()->details)->toBe([])
        ->and($first->is_default)->toBeTrue()
        ->and($second->is_default)->toBeFalse();

    $this->get(route('cv-sop-builder'))->assertInertia(fn (Assert $page) => $page
        ->component('cv-sop-builder')
        ->has('documents', 2)
        ->has('templates', 4));
    $this->get(route('cv-sop-builder', ['type' => 'sop']))->assertInertia(fn (Assert $page) => $page
        ->where('mode', 'sop')
        ->has('documents', 2)
        ->has('templates', 3));
});

test('a new CV can start from the student profile', function () {
    $student = User::factory()->create();
    $student->studentProfile()->create([
        'headline' => 'Policy graduate',
        'city' => 'Lagos',
        'country_id' => Country::factory()->create(['name' => 'Nigeria'])->id,
    ]);
    $student->educations()->create(['institution' => 'University of Lagos', 'degree' => 'BSc', 'is_current' => true, 'started_at' => '2020-09-01']);

    $document = newBuilderDocument($student, 'cv', ['use_profile' => true]);
    $education = $document->sections()->where('key', 'education')->firstOrFail();

    expect($document->details)->toMatchArray(['professional_title' => 'Policy graduate', 'location' => 'Lagos, Nigeria'])
        ->and($education->entries[0])->toMatchArray(['institution' => 'University of Lagos', 'start' => '2020-09', 'current' => true])
        ->and($education->isFilled())->toBeTrue();
});

test('sections with several entries are saved, reordered and removed', function () {
    $document = newBuilderDocument(User::factory()->create());
    $education = builderSection('education', ['entries' => [
        ['id' => 'a', 'degree' => 'MSc', 'institution' => 'Ibadan', 'start' => '2021-09', 'current' => true],
        ['id' => 'b', 'degree' => 'BSc', 'institution' => 'Lagos', 'start' => '2016', 'end' => '2020-07', 'unknown' => 'dropped'],
    ]]);
    $research = builderSection('research', ['entries' => [['id' => 'c', 'title' => 'Reading levels', 'organisation' => 'UNILAG']]]);

    saveBuilderDocument($document, ['sections' => [$education, $research], 'order' => ['research', 'education']])
        ->assertOk()
        ->assertJsonPath('revision', 1)
        ->assertJsonPath('progress.sections.education', true);

    $sections = $document->sections()->get();
    expect($sections->pluck('key')->all())->toBe(['research', 'education'])
        ->and($sections[1]->entries)->toHaveCount(2)
        ->and($sections[1]->entries[1])->not->toHaveKey('unknown');
});

test('only the parts that were sent are changed', function () {
    $document = newBuilderDocument(User::factory()->create());
    saveBuilderDocument($document, ['sections' => [builderSection('summary', ['content' => 'I study policy.'])]])->assertOk();
    saveBuilderDocument($document, ['settings' => ['font' => 'inter', 'accentColor' => '#0f6b5c']])->assertOk();

    $modern = BuilderTemplate::query()->where('slug', 'modern')->firstOrFail();
    $before = $document->sections()->get()->toArray();
    saveBuilderDocument($document, ['builder_template_id' => $modern->id])->assertOk();

    expect($document->refresh()->builder_template_id)->toBe($modern->id)
        ->and($document->sections()->get()->toArray())->toBe($before)
        ->and($document->settings)->toBe(['font' => 'inter', 'accentColor' => '#0f6b5c']);
});

test('an outdated save is refused and gets the newer version back', function () {
    $document = newBuilderDocument(User::factory()->create());
    saveBuilderDocument($document, ['title' => 'From the first tab'])->assertOk();

    saveBuilderDocument($document, ['revision' => 0, 'title' => 'From a stale tab'])
        ->assertConflict()
        ->assertJsonPath('document.title', 'From the first tab')
        ->assertJsonPath('document.revision', 1);

    expect($document->refresh()->title)->toBe('From the first tab');
});

test('a save that is sent again after a lost answer is applied once', function () {
    $document = newBuilderDocument(User::factory()->create());
    $save = ['revision' => 0, 'save_id' => 'same-save', 'title' => 'Once'];

    saveBuilderDocument($document, $save)->assertOk()->assertJsonPath('revision', 1);
    saveBuilderDocument($document, $save)->assertOk()->assertJsonPath('revision', 1);
});

test('unsafe or unreadable values are refused', function (array $changes, string $error) {
    $document = newBuilderDocument(User::factory()->create());

    saveBuilderDocument($document, $changes)->assertUnprocessable()->assertJsonValidationErrors($error);
    expect($document->refresh()->revision)->toBe(0);
})->with([
    'script link' => [['details' => ['linkedin_url' => 'javascript:alert(1)']], 'details.linkedin_url'],
    'light text' => [['settings' => ['textColor' => '#dddddd']], 'settings.textColor'],
    'huge type' => [['settings' => ['fontSize' => 40]], 'settings.fontSize'],
    'unknown font' => [['settings' => ['font' => 'comic']], 'settings.font'],
    'statement section' => [['sections' => [builderSection('narrative')]], 'sections.0.type'],
    'second education section' => [['sections' => [builderSection('education', ['key' => 'education-2'])]], 'sections'],
    'bad date' => [['sections' => [builderSection('awards', ['entries' => [['id' => 'a', 'date' => '2020-13']]])]], 'sections.0.entries.0.date'],
    'entries that are not a list' => [['sections' => [builderSection('awards', ['entries' => 'x'])]], 'sections.0.entries'],
    'sections that are not lists' => [['sections' => ['x']], 'sections.0'],
]);

test('half-typed values are kept so a draft is never lost', function () {
    $document = newBuilderDocument(User::factory()->create());

    saveBuilderDocument($document, ['details' => ['email' => 'amina@', 'linkedin_url' => 'https:']])->assertOk();

    expect($document->refresh()->details)->toBe(['email' => 'amina@', 'linkedin_url' => 'https:']);
});

test('a template must suit the kind of document', function () {
    $document = newBuilderDocument(User::factory()->create());
    $statement = BuilderTemplate::query()->where('type', 'sop')->firstOrFail();

    saveBuilderDocument($document, ['builder_template_id' => $statement->id])->assertJsonValidationErrors('builder_template_id');
});

test('progress follows what is in the document', function () {
    $document = newBuilderDocument(User::factory()->create(), 'sop');
    $page = fn () => $this->get(route('builder-documents.edit', $document));

    $page()->assertInertia(fn (Assert $page) => $page
        ->where('document.progress.strength', 0)
        ->where('document.progress.strengthLabel', 'Fresh start')
        ->where('document.progress.nextAction.field', 'university'));

    saveBuilderDocument($document, [
        'details' => ['university' => 'Leeds', 'programme' => 'MSc', 'word_limit' => 3],
        'sections' => $document->sections->map(fn ($section) => builderSection('narrative', [
            'key' => $section->key,
            'title' => $section->title,
            'content' => 'One.',
        ]))->all(),
    ])->assertOk()->assertJsonPath('progress.nextAction.label', 'Cut 3 words to meet the limit');

    saveBuilderDocument($document, ['details' => ['university' => 'Leeds', 'programme' => 'MSc', 'word_limit' => 6]])
        ->assertJsonPath('progress.strength', 100);
    expect($document->refresh()->status->value)->toBe('complete');
});

test('a student cannot touch another students document', function () {
    $document = newBuilderDocument(User::factory()->create());
    $application = Application::factory()->create(['student_id' => $document->user_id]);
    $this->actingAs(User::factory()->create());

    saveBuilderDocument($document, ['title' => 'Hijacked'])->assertForbidden();
    $this->post(route('builder-documents.duplicate', $document))->assertForbidden();
    $this->post(route('builder-documents.default', $document))->assertForbidden();
    $this->delete(route('builder-documents.destroy', $document), ['detach' => true])->assertForbidden();
    $this->delete(route('builder-documents.detach', [$document, $application]))->assertForbidden();

    expect($document->refresh()->title)->toBe('My CV');
});

test('a copy is separate from the original', function () {
    Storage::fake('local');
    $student = User::factory()->create();
    $document = newBuilderDocument($student);
    Storage::disk('local')->put('builder-photos/me.jpg', 'image');
    $document->update(['photo_path' => 'builder-photos/me.jpg']);
    saveBuilderDocument($document, ['sections' => [builderSection('summary', ['content' => 'Original'])]]);

    $this->post(route('builder-documents.duplicate', $document))->assertSessionHasNoErrors();
    $copy = $student->cvSopDocuments()->latest('id')->firstOrFail();
    saveBuilderDocument($copy, ['sections' => [builderSection('summary', ['content' => 'Changed'])]])->assertOk();

    expect($copy->title)->toBe('My CV (copy)')
        ->and($copy->is_default)->toBeFalse()
        ->and($document->sections()->where('key', 'summary')->value('content'))->toBe('Original');
    Storage::disk('local')->assertExists($copy->photo_path);

    $this->delete(route('builder-documents.destroy', $copy))->assertSessionHasNoErrors();
    Storage::disk('local')->assertMissing($copy->photo_path)->assertExists('builder-photos/me.jpg');
});

test('there is always one default while documents of a kind exist', function () {
    $student = User::factory()->create();
    $first = newBuilderDocument($student);
    $second = newBuilderDocument($student);

    $this->post(route('builder-documents.default', $second))->assertRedirect();
    expect($first->refresh()->is_default)->toBeFalse()->and($second->refresh()->is_default)->toBeTrue();

    $this->delete(route('builder-documents.destroy', $second))->assertRedirect();
    expect($first->refresh()->is_default)->toBeTrue();
});

test('attaching links the document, follows its title and never duplicates it', function () {
    $student = User::factory()->create();
    $document = newBuilderDocument($student);
    $application = Application::factory()->create(['student_id' => $student->id]);

    foreach ([1, 2] as $time) {
        $this->post(route('builder-documents.attach', $document), ['application_id' => $application->id])->assertSessionHasNoErrors();
    }
    saveBuilderDocument($document, ['title' => 'Policy CV'])->assertOk();

    expect($application->documents()->count())->toBe(1)
        ->and($application->documents()->first())
        ->title->toBe('Policy CV')
        ->type->toBe(ApplicationDocumentType::Cv)
        ->builder_document_id->toBe($document->id);
});

test('another CV can take the place of an attached one', function () {
    $student = User::factory()->create();
    $old = newBuilderDocument($student);
    $new = newBuilderDocument($student, 'cv', ['title' => 'Better CV']);
    $statement = newBuilderDocument($student, 'sop');
    $application = Application::factory()->create(['student_id' => $student->id]);
    $attached = ApplicationDocument::factory()->create([
        'application_id' => $application->id,
        'builder_document_id' => $old->id,
        'type' => ApplicationDocumentType::Cv,
        'version' => 1,
        'status' => ApplicationDocumentStatus::Approved,
        'file_path' => null,
    ]);
    $replace = fn (CvSopDocument $with) => $this->post(route('builder-documents.attach', $with), [
        'application_id' => $application->id,
        'replaces' => $attached->id,
    ]);

    $replace($statement)->assertSessionHasErrors('replaces');
    $replace($new)->assertSessionHasNoErrors();

    expect($attached->refresh())
        ->builder_document_id->toBe($new->id)
        ->title->toBe('Better CV')
        ->version->toBe(2)
        ->status->toBe(ApplicationDocumentStatus::Draft);
});

test('a mentor who reviewed one CV cannot open the one that replaced it', function () {
    $student = User::factory()->create();
    $old = newBuilderDocument($student);
    $new = newBuilderDocument($student);
    $mentorship = Mentorship::factory()->create(['student_id' => $student->id, 'status' => MentorshipStatus::Active]);
    $mentor = $mentorship->mentorProfile->user;
    $application = Application::factory()->create(['student_id' => $student->id]);
    $this->post(route('builder-documents.attach', $old), ['application_id' => $application->id]);
    $attached = $application->documents()->firstOrFail();
    $review = fn (User $by, DocumentReviewStatus $status) => DocumentReview::factory()->create([
        'application_document_id' => $attached->id,
        'mentor_id' => $by->id,
        'status' => $status,
    ]);
    $finished = $review($mentor, DocumentReviewStatus::Completed);
    $open = $review(User::factory()->create(), DocumentReviewStatus::Pending);
    $this->actingAs($mentor)->get(route('builder-documents.preview', $old))->assertOk();

    $this->actingAs($student)->post(route('builder-documents.attach', $new), [
        'application_id' => $application->id,
        'replaces' => $attached->id,
    ])->assertSessionHasNoErrors();

    $this->assertModelExists($finished);
    $this->assertModelMissing($open);
    $this->actingAs($mentor)->get(route('builder-documents.preview', $new))->assertForbidden();
    $this->get(route('builder-documents.preview', $old))->assertForbidden();
});

test('a student cannot attach to or replace on another students application', function () {
    $student = User::factory()->create();
    $document = newBuilderDocument($student);
    $theirs = Application::factory()->create();
    $mine = Application::factory()->create(['student_id' => $student->id]);
    $attached = ApplicationDocument::factory()->create(['application_id' => $theirs->id, 'builder_document_id' => 999]);

    $this->post(route('builder-documents.attach', $document), ['application_id' => $theirs->id])->assertSessionHasErrors('application_id');
    $this->post(route('builder-documents.attach', $document), ['application_id' => $mine->id, 'replaces' => $attached->id])
        ->assertSessionHasErrors('replaces');
});

test('detaching keeps an uploaded file and removes a plain link', function (?string $file) {
    $student = User::factory()->create();
    $document = newBuilderDocument($student);
    $application = Application::factory()->create(['student_id' => $student->id]);
    $attached = ApplicationDocument::factory()->create([
        'application_id' => $application->id,
        'builder_document_id' => $document->id,
        'file_path' => $file,
    ]);

    $this->delete(route('builder-documents.detach', [$document, $application]))->assertRedirect();

    $file === null
        ? $this->assertModelMissing($attached)
        : expect($attached->refresh()->builder_document_id)->toBeNull();
})->with([null, 'application-documents/1/cv.pdf']);

test('deleting an attached document needs confirmation and leaves no dead links', function () {
    $student = User::factory()->create();
    $document = newBuilderDocument($student);
    $application = Application::factory()->create(['student_id' => $student->id]);
    $archived = Application::factory()->create(['student_id' => $student->id]);

    foreach ([$application, $archived] as $target) {
        $this->post(route('builder-documents.attach', $document), ['application_id' => $target->id]);
    }
    $archived->delete();

    $this->delete(route('builder-documents.destroy', $document))->assertSessionHasErrors('detach');
    $this->assertModelExists($document);

    $this->delete(route('builder-documents.destroy', $document), ['detach' => true])->assertSessionHasNoErrors();
    $this->assertModelMissing($document);
    $this->assertDatabaseMissing('application_documents', ['builder_document_id' => $document->id]);
    $this->get("/applications/{$application->id}")->assertOk();
});

test('the number of documents is limited', function () {
    $student = User::factory()->create();
    CvSopDocument::factory()->count(50)->create(['user_id' => $student->id]);

    $this->actingAs($student)->post(route('builder-documents.store'), ['type' => 'cv'])->assertSessionHasErrors('title');
});

test('drafts from the previous builder keep their text', function () {
    $migration = require database_path('migrations/2026_12_30_000003_rebuild_builder_documents.php');
    $migration->down();
    DB::table('builder_templates')->delete();
    $student = User::factory()->create();
    $insert = function (string $type, array $sections) use ($student): int {
        $id = DB::table('cv_sop_documents')->insertGetId([
            'user_id' => $student->id, 'type' => $type, 'title' => 'Old', 'headline' => 'My headline', 'summary' => 'My summary',
        ]);

        foreach ($sections as $key => $content) {
            DB::table('cv_sop_sections')->insert(['document_id' => $id, 'key' => $key, 'title' => $key, 'content' => $content]);
        }

        return $id;
    };
    $cv = $insert('cv', ['profile' => 'My profile', 'education' => 'BSc, Lagos', 'experience' => null, 'skills' => 'Policy · Data']);
    $statement = $insert('sop', ['opening-story' => 'It began here.', 'academic-journey' => 'Then this.']);
    Schema::table('cv_sop_documents', function ($table): void {
        $table->dropIndex(['user_id']);
        $table->unique(['user_id', 'type']);
    });

    $migration->up();

    $cv = CvSopDocument::query()->findOrFail($cv);
    $sections = $cv->sections->keyBy('key');
    expect($cv->details)->toBe(['professional_title' => 'My headline'])
        ->and($cv->is_default)->toBeTrue()
        ->and($sections['summary']->content)->toBe("My summary\n\nMy profile")
        ->and($sections['education']->entries[0]['description'])->toBe('BSc, Lagos')
        ->and($sections['experience']->entries)->toBe([])
        ->and(array_column($sections['skills']->entries, 'name'))->toBe(['Policy', 'Data']);

    $statement = CvSopDocument::query()->findOrFail($statement);
    expect($statement->details)->toBe(['heading' => 'My headline', 'application_notes' => 'My summary'])
        ->and($statement->sections->firstWhere('key', 'introduction')->content)->toBe('It began here.')
        ->and(BuilderTemplate::query()->forType(BuilderTemplateType::Cv)->count())->toBe(4);

    $this->actingAs($student)->get(route('builder-documents.edit', $cv))->assertOk();

    // Rolling back and running it again must work too.
    $migration->down();
    $migration->up();
    expect(BuilderTemplate::query()->count())->toBe(7)
        ->and($cv->refresh()->details)->toBe(['professional_title' => 'My headline']);
});
