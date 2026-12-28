<?php

use App\Enums\ModerationAction;
use App\Enums\VerificationStatus;
use App\Models\Application;
use App\Models\ApplicationDocument;
use App\Models\ContentReport;
use App\Models\DocumentReview;
use App\Models\MentorProfile;
use App\Models\MentorReview;
use App\Models\MentorSession;
use App\Models\Mentorship;
use App\Models\User;
use App\Support\PlatformSettings;
use Inertia\Testing\AssertableInertia as Assert;

test('a mentor hidden by moderators stays hidden after saving their profile', function () {
    $admin = User::factory()->admin()->create();
    PlatformSettings::setMany(['require_mentor_verification' => false], $admin->id);
    $mentor = User::factory()->mentor()->create();
    $profile = MentorProfile::factory()->for($mentor)->create();
    $student = User::factory()->create();
    $report = ContentReport::factory()->create([
        'reportable_type' => $profile->getMorphClass(),
        'reportable_id' => $profile->id,
    ]);

    $this->actingAs($admin)
        ->post(route('admin-moderation.resolve', $report), ['action' => ModerationAction::UnpublishContent->value])
        ->assertSessionHasNoErrors();
    $this->actingAs($mentor)
        ->patch(route('mentor-profile.update'), ['name' => $mentor->name, 'availability_status' => 'available'])
        ->assertSessionHasNoErrors();

    expect($profile->refresh()->verification_status)->toBe(VerificationStatus::Pending)
        ->and(MentorProfile::query()->listed()->whereKey($profile->id)->exists())->toBeFalse();
    $this->actingAs($student)->get(route('mentors.show', $profile))->assertForbidden();

    $this->actingAs($admin)->post(route('admin-mentors.verify', $profile))->assertRedirect();

    $this->actingAs($student)->get(route('mentors.show', $profile))->assertOk();
});

test('a mentor loses access to documents when the student ends the mentorship', function () {
    $mentor = User::factory()->mentor()->create();
    $student = User::factory()->create();
    $mentorship = Mentorship::factory()->create([
        'student_id' => $student->id,
        'mentor_profile_id' => MentorProfile::factory()->for($mentor)->create()->id,
    ]);
    $application = Application::factory()->create(['student_id' => $student->id]);
    [$open, $finished] = ApplicationDocument::factory()->count(2)->create(['application_id' => $application->id]);
    $openReview = DocumentReview::factory()->create(['application_document_id' => $open->id, 'mentor_id' => $mentor->id]);
    $finishedReview = DocumentReview::factory()->completed()->create(['application_document_id' => $finished->id, 'mentor_id' => $mentor->id]);

    expect($mentor->can('view', $finished))->toBeTrue()
        ->and($mentor->can('update', $openReview))->toBeTrue();

    $this->actingAs($student)->delete(route('mentorships.destroy', $mentorship))->assertRedirect();

    $this->assertModelMissing($openReview);
    $this->assertModelExists($finishedReview);
    expect($mentor->can('view', $finished))->toBeFalse()
        ->and($mentor->can('update', $finishedReview))->toBeFalse();
    $this->actingAs($mentor)
        ->get(route('mentor-learners.show', $mentorship))
        ->assertInertia(fn (Assert $page) => $page
            ->has('applications', 0)
            ->where('learner.applicationCount', 0)
            ->where('learner.email', null));
});

test('a mentor cannot reopen a mentorship they completed', function () {
    $mentor = User::factory()->mentor()->create();
    $mentorship = Mentorship::factory()->create([
        'mentor_profile_id' => MentorProfile::factory()->for($mentor)->create()->id,
    ]);
    $change = fn (string $status) => $this->actingAs($mentor)
        ->patch(route('mentor-learners.update', $mentorship), ['status' => $status]);

    $change('completed')->assertSessionHasNoErrors();
    $change('active')->assertSessionHasErrors('status');

    expect($mentorship->refresh()->status->value)->toBe('completed');
});

test('a review deleted by moderators cannot be posted again', function () {
    $student = User::factory()->create();
    $profile = MentorProfile::factory()->create();
    $mentorship = Mentorship::factory()->create(['student_id' => $student->id, 'mentor_profile_id' => $profile->id]);
    MentorSession::factory()->create([
        'mentorship_id' => $mentorship->id,
        'status' => 'completed',
        'scheduled_at' => now()->subDay(),
    ]);
    $rate = fn () => $this->actingAs($student)
        ->post(route('mentorships.review', $mentorship), ['rating' => 1, 'comment' => 'Abusive text'])
        ->assertRedirect();

    $rate();
    $review = MentorReview::query()->sole();
    $report = ContentReport::factory()->create([
        'reportable_type' => $review->getMorphClass(),
        'reportable_id' => $review->id,
    ]);
    $this->actingAs(User::factory()->admin()->create())
        ->post(route('admin-moderation.resolve', $report), ['action' => ModerationAction::DeleteContent->value])
        ->assertSessionHasNoErrors();

    expect($review->refresh()->comment)->toBeNull();
    $rate();

    expect($profile->reviews()->count())->toBe(0)
        ->and($profile->refresh()->reviews_count)->toBe(0);
});
