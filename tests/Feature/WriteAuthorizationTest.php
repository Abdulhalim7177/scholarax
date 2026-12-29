<?php

use App\Models\Application;
use App\Models\ApplicationDocument;
use App\Models\ApplicationTask;
use App\Models\BuilderTemplate;
use App\Models\ContentBlock;
use App\Models\ContentReport;
use App\Models\Country;
use App\Models\CvSopDocument;
use App\Models\DocumentReview;
use App\Models\Education;
use App\Models\ExpertiseTag;
use App\Models\FieldOfStudy;
use App\Models\ImpactStat;
use App\Models\MentorAvailabilitySlot;
use App\Models\MentorProfile;
use App\Models\MentorSession;
use App\Models\Mentorship;
use App\Models\ReportExport;
use App\Models\Scholarship;
use App\Models\StudyLevel;
use App\Models\Testimonial;
use App\Models\TestScore;
use App\Models\User;
use App\Models\WorkExperience;

/**
 * Build the records referenced by the application write routes.
 *
 * @return array<string, mixed>
 */
function writeAuthorizationFixtures(): array
{
    $student = User::factory()->create();
    $mentor = User::factory()->mentor()->create();
    $profile = MentorProfile::factory()->create(['user_id' => $mentor->id]);

    $scholarship = Scholarship::factory()->create();
    $application = Application::factory()->create([
        'student_id' => $student->id,
        'scholarship_id' => $scholarship->id,
    ]);

    $mentorship = Mentorship::factory()->create([
        'mentor_profile_id' => $profile->id,
        'student_id' => $student->id,
    ]);

    return [
        'student' => $student,
        'mentor' => $mentor,
        'profile' => $profile,
        'scholarship' => $scholarship,
        'application' => $application,
        'task' => ApplicationTask::factory()->create(['application_id' => $application->id]),
        'document' => ApplicationDocument::factory()->create(['application_id' => $application->id]),
        'education' => Education::factory()->create(['user_id' => $student->id]),
        'experience' => WorkExperience::factory()->create(['user_id' => $student->id]),
        'score' => TestScore::factory()->create(['user_id' => $student->id]),
        'mentorship' => $mentorship,
        'session' => MentorSession::factory()->create(['mentorship_id' => $mentorship->id]),
        'builderDocument' => CvSopDocument::factory()->create(['user_id' => $student->id]),
        'review' => DocumentReview::factory()->create([
            'mentor_id' => $mentor->id,
            'application_document_id' => ApplicationDocument::factory(),
        ]),
        'contentReport' => ContentReport::factory()->create([
            'reportable_type' => MentorProfile::class,
            'reportable_id' => $profile->id,
        ]),
        'slot' => MentorAvailabilitySlot::factory()->create([
            'mentor_profile_id' => $profile->id,
        ]),
        'expertise' => ExpertiseTag::factory()->create(),
        'country' => Country::factory()->create(),
        'level' => StudyLevel::factory()->create(),
        'field' => FieldOfStudy::factory()->create(),
        'testimonial' => Testimonial::factory()->create(),
        'impactStat' => ImpactStat::factory()->create(),
        'contentBlock' => ContentBlock::factory()->create(),
        'builderTemplate' => BuilderTemplate::factory()->create(),
        'reportExport' => ReportExport::factory()->create(),
    ];
}

/**
 * Build the admin write routes covering every guarded mutation.
 *
 * @param  array<string, mixed>  $fixtures
 * @return array<int, array{0: string, 1: string}>
 */
function adminWriteRoutes(array $fixtures): array
{
    $routes = [
        ['patch', route('admin-users.role', $fixtures['student'])],
        ['patch', route('admin-users.status', $fixtures['student'])],
        ['post', route('admin-users.verify-email', $fixtures['student'])],
        ['delete', route('admin-users.destroy', $fixtures['student'])],
        ['post', route('admin-scholarships.store')],
        ['patch', route('admin-scholarships.update', $fixtures['scholarship'])],
        ['delete', route('admin-scholarships.destroy', $fixtures['scholarship'])],
        ['post', route('admin-scholarships.approve', $fixtures['scholarship'])],
        ['post', route('admin-scholarships.reject', $fixtures['scholarship'])],
        ['post', route('admin-scholarships.check', $fixtures['scholarship'])],
        ['post', route('admin-scholarships.archive', $fixtures['scholarship'])],
        ['post', route('admin-scholarships.feature', $fixtures['scholarship'])],
        ['post', route('admin-scholarships.restore', $fixtures['scholarship'])],
        ['post', route('admin-mentors.verify', $fixtures['profile'])],
        ['post', route('admin-mentors.reject', $fixtures['profile'])],
        ['post', route('admin-mentors.feature', $fixtures['profile'])],
        ['patch', route('admin-applications.status', $fixtures['application'])],
        ['post', route('admin-moderation.resolve', $fixtures['contentReport'])],
        ['post', route('admin-moderation.dismiss', $fixtures['contentReport'])],
        ['post', route('admin-moderation.reopen', $fixtures['contentReport'])],
        ['post', route('admin-reports.export')],
        ['post', route('admin-reports.exports.retry', $fixtures['reportExport'])],
        ['delete', route('admin-reports.exports.destroy', $fixtures['reportExport'])],
        ['patch', route('admin-settings.update')],
    ];

    $referenceIds = [
        'countries' => $fixtures['country']->id,
        'study-levels' => $fixtures['level']->id,
        'fields' => $fixtures['field']->id,
        'expertise-tags' => $fixtures['expertise']->id,
    ];

    foreach ($referenceIds as $type => $id) {
        $routes[] = ['post', route('admin-reference-data.store', $type)];
        $routes[] = ['patch', route('admin-reference-data.update', [$type, $id])];
        $routes[] = ['delete', route('admin-reference-data.destroy', [$type, $id])];
    }

    $contentIds = [
        'testimonials' => $fixtures['testimonial']->id,
        'impact-stats' => $fixtures['impactStat']->id,
        'content-blocks' => $fixtures['contentBlock']->id,
        'builder-templates' => $fixtures['builderTemplate']->id,
    ];

    foreach ($contentIds as $type => $id) {
        $routes[] = ['post', route('admin-content.store', $type)];
        $routes[] = ['patch', route('admin-content.update', [$type, $id])];
        $routes[] = ['delete', route('admin-content.destroy', [$type, $id])];
        $routes[] = ['post', route('admin-content.toggle', [$type, $id])];
    }

    return $routes;
}

test('guests are redirected from every application write route', function () {
    $fixtures = writeAuthorizationFixtures();

    $routes = [
        ['post', route('saved-scholarships.store', $fixtures['scholarship'])],
        ['delete', route('saved-scholarships.destroy', $fixtures['scholarship'])],
        ['patch', route('student-profile.update')],
        ['post', route('student-profile.educations.store')],
        ['patch', route('student-profile.educations.update', $fixtures['education'])],
        ['delete', route('student-profile.educations.destroy', $fixtures['education'])],
        ['post', route('student-profile.work-experiences.store')],
        ['patch', route('student-profile.work-experiences.update', $fixtures['experience'])],
        ['delete', route('student-profile.work-experiences.destroy', $fixtures['experience'])],
        ['post', route('student-profile.test-scores.store')],
        ['patch', route('student-profile.test-scores.update', $fixtures['score'])],
        ['delete', route('student-profile.test-scores.destroy', $fixtures['score'])],
        ['post', route('applications.store')],
        ['patch', route('applications.update', $fixtures['application'])],
        ['post', route('application-tasks.store', $fixtures['application'])],
        ['patch', route('application-tasks.update', [$fixtures['application'], $fixtures['task']])],
        ['delete', route('application-tasks.destroy', [$fixtures['application'], $fixtures['task']])],
        ['post', route('application-documents.store', $fixtures['application'])],
        ['patch', route('application-documents.update', [$fixtures['application'], $fixtures['document']])],
        ['delete', route('application-documents.destroy', [$fixtures['application'], $fixtures['document']])],
        ['post', route('mentorships.store')],
        ['post', route('student-sessions.store', $fixtures['mentorship'])],
        ['patch', route('builder-documents.update', $fixtures['builderDocument'])],
        ['post', route('builder-documents.store')],
        ['delete', route('builder-documents.destroy', $fixtures['builderDocument'])],
        ['post', route('builder-documents.duplicate', $fixtures['builderDocument'])],
        ['post', route('builder-documents.default', $fixtures['builderDocument'])],
        ['post', route('builder-documents.photo.store', $fixtures['builderDocument'])],
        ['delete', route('builder-documents.photo.destroy', $fixtures['builderDocument'])],
        ['post', route('builder-documents.attach', $fixtures['builderDocument'])],
        ['delete', route('builder-documents.detach', [$fixtures['builderDocument'], $fixtures['application']])],
        ['patch', route('mentor-review-queue.update', $fixtures['review'])],
        ['post', route('mentor-requests.accept', $fixtures['mentorship'])],
        ['post', route('mentor-requests.decline', $fixtures['mentorship'])],
        ['post', route('mentor-sessions.store')],
        ['patch', route('mentor-sessions.update', $fixtures['session'])],
        ['post', route('mentor-messages.store')],
        ['patch', route('mentor-profile.update')],
        ['post', route('mentor-profile.expertise.store')],
        ['delete', route('mentor-profile.expertise.destroy', $fixtures['expertise'])],
        ['post', route('mentor-profile.availability.store')],
        ['patch', route('mentor-profile.availability.update', $fixtures['slot'])],
        ['delete', route('mentor-profile.availability.destroy', $fixtures['slot'])],
        ...adminWriteRoutes($fixtures),
    ];

    foreach ($routes as [$method, $uri]) {
        $this->{$method}($uri)->assertRedirect(route('login'));
    }
});

test('non admins cannot perform admin writes', function () {
    $fixtures = writeAuthorizationFixtures();
    $routes = adminWriteRoutes($fixtures);

    foreach ([$fixtures['student'], $fixtures['mentor']] as $actor) {
        foreach ($routes as [$method, $uri]) {
            $this->actingAs($actor)->{$method}($uri)->assertForbidden();
        }
    }
});

test('students cannot write to another students records', function () {
    $fixtures = writeAuthorizationFixtures();
    $intruder = User::factory()->create();

    $this->actingAs($intruder)
        ->post(route('application-tasks.store', $fixtures['application']), [
            'title' => 'Hijacked task',
        ])
        ->assertForbidden();

    $this->actingAs($intruder)
        ->patch(route('application-documents.update', [
            $fixtures['application'],
            $fixtures['document'],
        ]), ['title' => 'Hijacked document'])
        ->assertForbidden();

    $this->actingAs($intruder)
        ->delete(route('application-documents.destroy', [
            $fixtures['application'],
            $fixtures['document'],
        ]))
        ->assertForbidden();

    $this->actingAs($intruder)
        ->patch(route('student-profile.work-experiences.update', $fixtures['experience']), [
            'organization' => 'Hijacked Org',
            'role' => 'Hijacked role',
        ])
        ->assertForbidden();

    $this->actingAs($intruder)
        ->delete(route('student-profile.work-experiences.destroy', $fixtures['experience']))
        ->assertForbidden();

    $this->actingAs($intruder)
        ->patch(route('student-profile.test-scores.update', $fixtures['score']), [
            'type' => 'IELTS',
            'score' => '9.0',
        ])
        ->assertForbidden();

    $this->actingAs($intruder)
        ->delete(route('student-profile.test-scores.destroy', $fixtures['score']))
        ->assertForbidden();

    expect($fixtures['task']->refresh()->title)->not->toBe('Hijacked task')
        ->and($fixtures['document']->refresh()->title)->not->toBe('Hijacked document')
        ->and($fixtures['experience']->refresh()->organization)->not->toBe('Hijacked Org')
        ->and($fixtures['score']->refresh()->score)->not->toBe('9.0');
});

test('students cannot attach or detach their builder document on another students application', function () {
    $fixtures = writeAuthorizationFixtures();
    $intruder = User::factory()->create();
    $intruderDocument = CvSopDocument::factory()->create(['user_id' => $intruder->id]);

    $this->actingAs($intruder)
        ->post(route('builder-documents.attach', $intruderDocument), [
            'application_id' => $fixtures['application']->id,
        ])
        ->assertSessionHasErrors('application_id');

    $this->actingAs($intruder)
        ->delete(route('builder-documents.detach', [
            $intruderDocument,
            $fixtures['application'],
        ]))
        ->assertForbidden();

    $this->assertDatabaseMissing('application_documents', [
        'application_id' => $fixtures['application']->id,
        'builder_document_id' => $intruderDocument->id,
    ]);
});

test('mentors cannot update another mentors session', function () {
    $fixtures = writeAuthorizationFixtures();
    $otherMentor = User::factory()->mentor()->create();
    MentorProfile::factory()->create(['user_id' => $otherMentor->id]);

    $this->actingAs($otherMentor)
        ->patch(route('mentor-sessions.update', $fixtures['session']), [
            'status' => 'completed',
        ])
        ->assertForbidden();
});
