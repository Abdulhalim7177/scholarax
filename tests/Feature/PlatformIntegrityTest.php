<?php

use App\Enums\ApplicationStatus;
use App\Enums\ScholarshipStatus;
use App\Enums\TeamRole;
use App\Models\Application;
use App\Models\ApplicationDocument;
use App\Models\MentorProfile;
use App\Models\Scholarship;
use App\Models\Team;
use App\Models\User;
use App\Support\AdminData;
use App\Support\Csv;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

test('students can save a scholarship through the url the interface uses', function () {
    $student = User::factory()->create();
    $scholarship = Scholarship::factory()->create();

    $this->actingAs($student)->post("/saved-scholarships/{$scholarship->slug}")->assertRedirect();
    expect($student->savedScholarships()->count())->toBe(1);

    $this->actingAs($student)
        ->get('/scholarships?saved=1')
        ->assertInertia(fn (Assert $page) => $page->has('scholarships.data', 1)->where('filters.saved', true));

    $this->actingAs($student)->delete("/saved-scholarships/{$scholarship->slug}")->assertRedirect();
    expect($student->savedScholarships()->count())->toBe(0);
});

test('administrators can manage a scholarship through the urls the interface uses', function () {
    $admin = User::factory()->admin()->create();
    $scholarship = Scholarship::factory()->pending()->create();
    $url = "/admin-scholarships/{$scholarship->slug}";

    $this->actingAs($admin)->get("{$url}/edit")->assertOk();
    $this->actingAs($admin)->post("{$url}/approve")->assertRedirect();
    expect($scholarship->refresh()->status)->toBe(ScholarshipStatus::Live);
    $this->actingAs($admin)->post("{$url}/feature")->assertRedirect();
    $this->actingAs($admin)->post("{$url}/archive")->assertRedirect();
    $this->actingAs($admin)->delete($url)->assertRedirect();
    $this->assertSoftDeleted($scholarship);
    $this->actingAs($admin)->post("/admin-scholarships/{$scholarship->id}/restore")->assertRedirect();
    $this->assertNotSoftDeleted($scholarship);
});

test('expired scholarships are not listed, cannot be applied to, and are closed daily', function () {
    $student = User::factory()->create();
    $expired = Scholarship::factory()->create(['deadline_at' => now()->subDays(2)]);
    $today = Scholarship::factory()->create(['deadline_at' => now()->startOfDay()]);

    $this->actingAs($student)
        ->get('/scholarships')
        ->assertInertia(fn (Assert $page) => $page
            ->has('scholarships.data', 1)
            ->where('scholarships.data.0.id', $today->id));
    $this->actingAs($student)
        ->post('/applications', ['scholarship_id' => $expired->id])
        ->assertSessionHasErrors('scholarship_id');

    $this->artisan('platform:close-expired-scholarships')->assertSuccessful();
    expect($expired->refresh()->status)->toBe(ScholarshipStatus::Closed)
        ->and($today->refresh()->status)->toBe(ScholarshipStatus::Live);
});

test('student pages keep working after a scholarship is deleted', function () {
    $student = User::factory()->create();
    $application = Application::factory()->create(['student_id' => $student->id]);
    $application->scholarship->delete();

    foreach (['/applications', "/applications/{$application->id}", '/dashboard', '/cv-sop-builder'] as $url) {
        $this->actingAs($student)->get($url)->assertOk();
    }
});

test('scholarship views are counted once per session and never for administrators', function () {
    $scholarship = Scholarship::factory()->create();
    $student = User::factory()->create();

    $this->actingAs($student)->get("/scholarships/{$scholarship->slug}")->assertOk();
    $this->actingAs($student)->get("/scholarships/{$scholarship->slug}")->assertOk();
    expect($scholarship->refresh()->views_count)->toBe(1);

    session()->flush();
    $this->actingAs(User::factory()->admin()->create())->get("/scholarships/{$scholarship->slug}")->assertOk();
    expect($scholarship->refresh()->views_count)->toBe(1);
});

test('the application page separates the custom next step from the suggested one', function () {
    $student = User::factory()->create();
    $application = Application::factory()->create(['student_id' => $student->id, 'next_step' => null]);

    $this->actingAs($student)
        ->get("/applications/{$application->id}")
        ->assertInertia(fn (Assert $page) => $page
            ->where('application.customNextStep', null)
            ->whereType('application.nextStep', 'string'));
});

test('team pages are private and ownership cannot be handed out', function () {
    $owner = User::factory()->create();
    $team = Team::factory()->create();
    $team->members()->attach($owner, ['role' => TeamRole::Owner->value]);

    $this->actingAs(User::factory()->create())->get(route('teams.edit', $team))->assertForbidden();
    $this->actingAs($owner)
        ->post(route('teams.invitations.store', $team), ['email' => 'new@example.com', 'role' => 'owner'])
        ->assertSessionHasErrors('role');
});

test('deleting an account removes its private files', function () {
    Storage::fake('local');
    $student = User::factory()->create();
    $application = Application::factory()->create(['student_id' => $student->id]);
    ApplicationDocument::factory()->create(['application_id' => $application->id, 'file_path' => 'docs/cv.pdf']);
    Storage::disk('local')->put('docs/cv.pdf', 'private');

    $this->actingAs($student)
        ->delete(route('profile.destroy'), ['password' => 'password'])
        ->assertSessionHasNoErrors();

    $this->assertModelMissing($student);
    Storage::disk('local')->assertMissing('docs/cv.pdf');
});

test('the last active administrator cannot delete their account', function () {
    $admin = User::factory()->admin()->create();
    User::factory()->admin()->suspended()->create();

    $this->actingAs($admin)
        ->delete(route('profile.destroy'), ['password' => 'password'])
        ->assertSessionHasErrors('password');

    $this->assertModelExists($admin);
});

test('administrators browsing mentor pages do not join the verification queue', function () {
    $this->actingAs(User::factory()->admin()->create())->get('/mentor-sessions')->assertOk();

    expect(MentorProfile::query()->count())->toBe(0);
});

test('csv exports neutralise spreadsheet formulas', function () {
    expect(Csv::build([['=1+1', '@cmd', '-5', 'Plain', -5]]))->toBe("'=1+1,'@cmd,-5,Plain,-5\n");
});

test('a status change is written to the application history once', function () {
    $admin = User::factory()->admin()->create();
    $application = Application::factory()->create();

    expect($application->transitionTo(ApplicationStatus::Submitted, $admin))->toBeTrue()
        ->and($application->transitionTo(ApplicationStatus::Submitted, $admin))->toBeFalse()
        ->and($application->submitted_at)->not->toBeNull();
});

test('admin aggregates build with data in every table', function () {
    Application::factory()->count(2)->create();

    expect(AdminData::reports())->toBeArray()->and(AdminData::dashboard())->toBeArray();
});

test('mentors are sent to their own dashboard', function () {
    $this->actingAs(User::factory()->mentor()->create())->get('/dashboard')->assertRedirect('/mentor-dashboard');
});

test('the home page search offers only filters with open scholarships', function () {
    $open = Scholarship::factory()->create();
    Scholarship::factory()->create(['deadline_at' => now()->subDays(3)]);

    $this->get('/')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('searchOptions.countries', 1)
            ->where('searchOptions.countries.0.value', (string) $open->host_country_id));
});
