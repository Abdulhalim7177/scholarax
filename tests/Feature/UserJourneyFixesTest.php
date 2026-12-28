<?php

use App\Enums\DocumentReviewStatus;
use App\Enums\VerificationStatus;
use App\Models\AdminAuditLog;
use App\Models\Application;
use App\Models\ApplicationDocument;
use App\Models\Country;
use App\Models\DocumentReview;
use App\Models\MentorProfile;
use App\Models\Mentorship;
use App\Models\StudentProfile;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('a country on someone’s profile cannot be deleted', function (string $profile) {
    $country = Country::factory()->create();
    $profile::factory()->create(['country_id' => $country->id]);

    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)
        ->get(route('admin-reference-data.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('countries', fn ($countries) => collect($countries)->firstWhere('id', $country->id)['usage'] === 1));

    $this->actingAs($admin)
        ->delete(route('admin-reference-data.destroy', ['type' => 'countries', 'id' => $country->id]))
        ->assertRedirect();

    $this->assertModelExists($country);
})->with([StudentProfile::class, MentorProfile::class]);

test('a rejected mentor sees the reason and returns to the queue after an update', function () {
    $mentor = User::factory()->mentor()->create();
    $profile = MentorProfile::factory()->for($mentor)->create([
        'verification_status' => VerificationStatus::Rejected,
        'verification_note' => 'Add proof of employment.',
    ]);

    $this->actingAs($mentor)
        ->get(route('mentor-profile.edit'))
        ->assertInertia(fn (Assert $page) => $page->where('verification.note', 'Add proof of employment.'));

    $this->actingAs($mentor)
        ->patch(route('mentor-profile.update'), [
            'name' => $mentor->name,
            'headline' => 'Literacy mentor',
            'availability_status' => 'available',
        ])
        ->assertSessionHasNoErrors();

    expect($profile->refresh()->verification_status)->toBe(VerificationStatus::Pending);
});

test('a missing page links back to the app', function () {
    $this->get('/no-such-page')
        ->assertNotFound()
        ->assertSee('The page may have moved')
        ->assertSee('href="/"', false);
});

test('asking for another review starts with empty feedback', function () {
    $student = User::factory()->create();
    $profile = MentorProfile::factory()->create();
    $mentorship = Mentorship::factory()->create([
        'student_id' => $student->id,
        'mentor_profile_id' => $profile->id,
    ]);
    $application = Application::factory()->create(['student_id' => $student->id]);
    $document = ApplicationDocument::factory()->create([
        'application_id' => $application->id,
        'file_path' => 'application-documents/letter.pdf',
    ]);
    $review = DocumentReview::factory()->create([
        'application_document_id' => $document->id,
        'mentor_id' => $profile->user_id,
        'status' => DocumentReviewStatus::Completed,
        'feedback' => 'Please rewrite the opening.',
    ]);

    $this->actingAs($student)
        ->post(route('application-documents.reviews.store', [$application, $document]), [
            'mentorship_id' => $mentorship->id,
        ])
        ->assertSessionHasNoErrors();

    expect($review->refresh()->status)->toBe(DocumentReviewStatus::Pending)
        ->and($review->feedback)->toBeNull();
});

test('changing the platform settings is recorded in the activity log', function () {
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)
        ->patch(route('admin-settings.update'), [
            'require_mentor_verification' => true,
            'review_new_scholarships' => false,
            'report_notifications' => true,
            'weekly_platform_digest' => false,
            'default_timezone' => 'UTC',
            'application_data_retention_months' => 24,
        ])
        ->assertSessionHasNoErrors();

    expect(AdminAuditLog::query()->where('action', 'settings.updated')->count())->toBe(1);
});
