<?php

use App\Enums\ApplicationStatus;
use App\Enums\ModerationAction;
use App\Enums\ReportReason;
use App\Enums\ReportStatus;
use App\Enums\ScholarshipStatus;
use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Enums\VerificationStatus;
use App\Models\AdminAuditLog;
use App\Models\Application;
use App\Models\BuilderTemplate;
use App\Models\ContentBlock;
use App\Models\ContentReport;
use App\Models\Country;
use App\Models\ImpactStat;
use App\Models\MentorProfile;
use App\Models\ReportExport;
use App\Models\Scholarship;
use App\Models\StudyLevel;
use App\Models\Testimonial;
use App\Models\User;
use App\Support\PlatformSettings;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

test('admins can inspect a user and change their role and status', function () {
    $admin = User::factory()->admin()->create();
    $student = User::factory()->create([
        'name' => 'Amina Yusuf',
        'email_verified_at' => null,
    ]);

    $this->actingAs($admin)
        ->get(route('admin-users.show', $student))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin-user-detail')
            ->where('user.id', $student->id)
            ->where('user.name', 'Amina Yusuf')
            ->has('roles'));

    $this->actingAs($admin)
        ->post(route('admin-users.verify-email', $student))
        ->assertRedirect();

    expect($student->refresh()->email_verified_at)->not->toBeNull();

    $this->actingAs($admin)
        ->patch(route('admin-users.role', $student), ['role' => UserRole::Mentor->value])
        ->assertRedirect();

    expect($student->refresh()->role)->toBe(UserRole::Mentor)
        ->and($student->mentorProfile)->not->toBeNull();

    $this->actingAs($admin)
        ->patch(route('admin-users.status', $student), [
            'status' => UserStatus::Suspended->value,
            'suspension_reason' => 'Repeated policy violations.',
        ])
        ->assertRedirect();

    $student->refresh();

    expect($student->status)->toBe(UserStatus::Suspended)
        ->and($student->suspension_reason)->toBe('Repeated policy violations.')
        ->and($student->suspended_at)->not->toBeNull();

    $this->actingAs($student)
        ->get('/dashboard')
        ->assertRedirect('/login');

    $this->assertDatabaseHas('admin_audit_logs', [
        'admin_id' => $admin->id,
        'action' => 'user.suspended',
    ]);
});

test('admins cannot suspend themselves or remove the last admin', function () {
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)
        ->patch(route('admin-users.status', $admin), [
            'status' => UserStatus::Suspended->value,
            'suspension_reason' => 'Testing',
        ])
        ->assertForbidden();

    $this->actingAs($admin)
        ->patch(route('admin-users.role', $admin), ['role' => UserRole::Student->value])
        ->assertForbidden();

    $other = User::factory()->admin()->create();

    $this->actingAs($admin)
        ->delete(route('admin-users.destroy', $other))
        ->assertRedirect();

    expect(User::query()->find($other->id))->toBeNull();
});

test('admins can inspect and feature or reject a mentor', function () {
    $admin = User::factory()->admin()->create();
    $profile = MentorProfile::factory()->create([
        'verification_status' => VerificationStatus::Pending,
        'is_featured' => false,
    ]);

    $this->actingAs($admin)
        ->get(route('admin-mentors.show', $profile))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin-mentor-detail')
            ->where('mentor.id', $profile->id)
            ->has('expertise'));

    $this->actingAs($admin)
        ->post(route('admin-mentors.feature', $profile))
        ->assertRedirect();

    expect($profile->refresh()->is_featured)->toBeTrue();

    $this->actingAs($admin)
        ->post(route('admin-mentors.reject', $profile), [
            'decision' => VerificationStatus::Rejected->value,
            'note' => 'Please add credential evidence.',
        ])
        ->assertRedirect();

    $profile->refresh();

    expect($profile->verification_status)->toBe(VerificationStatus::Rejected)
        ->and($profile->verification_note)->toBe('Please add credential evidence.');

    $this->assertDatabaseHas('admin_audit_logs', [
        'admin_id' => $admin->id,
        'action' => 'mentor.rejected',
    ]);
});

test('admins can inspect an application and update its stage with history', function () {
    $admin = User::factory()->admin()->create();
    $application = Application::factory()->create([
        'status' => ApplicationStatus::Draft,
        'progress' => 30,
        'deadline_at' => now()->addDays(10),
    ]);

    $this->actingAs($admin)
        ->get(route('admin-applications.show', $application))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin-application-detail')
            ->where('application.id', $application->id)
            ->has('statuses'));

    $this->actingAs($admin)
        ->patch(route('admin-applications.status', $application), [
            'status' => ApplicationStatus::Submitted->value,
            'note' => 'Supporting documents verified.',
        ])
        ->assertRedirect();

    $application->refresh();

    expect($application->status)->toBe(ApplicationStatus::Submitted)
        ->and($application->submitted_at)->not->toBeNull()
        ->and($application->statusHistories()->count())->toBe(1)
        ->and($application->statusHistories()->first()->note)->toBe('Supporting documents verified.');

    $this->assertDatabaseHas('admin_audit_logs', [
        'admin_id' => $admin->id,
        'action' => 'application.status_updated',
    ]);
});

test('admins can archive, reject, feature and restore scholarships', function () {
    $admin = User::factory()->admin()->create();
    $live = Scholarship::factory()->create(['status' => ScholarshipStatus::Live]);
    $pending = Scholarship::factory()->pending()->create();

    $this->actingAs($admin)
        ->post(route('admin-scholarships.archive', $live))
        ->assertRedirect();

    expect($live->refresh()->status)->toBe(ScholarshipStatus::Archived)
        ->and($live->published_at)->toBeNull();

    $this->actingAs($admin)
        ->post(route('admin-scholarships.feature', $live))
        ->assertRedirect();

    expect($live->refresh()->is_featured)->toBeTrue();

    $this->actingAs($admin)
        ->post(route('admin-scholarships.reject', $pending))
        ->assertRedirect();

    expect($pending->refresh()->status)->toBe(ScholarshipStatus::Draft);

    $this->actingAs($admin)
        ->delete(route('admin-scholarships.destroy', $live))
        ->assertRedirect();

    expect(Scholarship::withTrashed()->find($live->id)?->trashed())->toBeTrue();

    $this->actingAs($admin)
        ->post(route('admin-scholarships.restore', $live->id))
        ->assertRedirect(route('admin-scholarships.edit', $live));

    $restored = Scholarship::query()->findOrFail($live->id);

    expect($restored->status)->toBe(ScholarshipStatus::Draft);
});

test('moderation actions update the reported content and reports can be reopened', function () {
    $admin = User::factory()->admin()->create();
    $reporter = User::factory()->create();
    $scholarship = Scholarship::factory()->create(['status' => ScholarshipStatus::Live]);
    $report = ContentReport::factory()->create([
        'reporter_id' => $reporter->id,
        'reportable_type' => Scholarship::class,
        'reportable_id' => $scholarship->id,
        'reason' => ReportReason::Misinformation,
        'status' => ReportStatus::Open,
    ]);

    $this->actingAs($admin)
        ->post(route('admin-moderation.resolve', $report), [
            'resolution_note' => 'Listing contains outdated deadline.',
            'action' => ModerationAction::UnpublishContent->value,
        ])
        ->assertRedirect();

    $report->refresh();

    expect($report->status)->toBe(ReportStatus::Resolved)
        ->and($report->resolution_action)->toBe(ModerationAction::UnpublishContent)
        ->and($scholarship->refresh()->status)->toBe(ScholarshipStatus::Archived)
        ->and($scholarship->is_featured)->toBeFalse();

    $this->actingAs($admin)
        ->post(route('admin-moderation.reopen', $report))
        ->assertRedirect();

    expect($report->refresh()->status)->toBe(ReportStatus::Open)
        ->and($report->resolution_action)->toBeNull();
});

test('report notifications setting controls reporter decision events', function () {
    $admin = User::factory()->admin()->create();
    $reporter = User::factory()->create();
    $profile = MentorProfile::factory()->create();
    $report = ContentReport::factory()->create([
        'reporter_id' => $reporter->id,
        'reportable_type' => MentorProfile::class,
        'reportable_id' => $profile->id,
        'reason' => ReportReason::Spam,
        'status' => ReportStatus::Open,
    ]);

    PlatformSettings::setMany(['report_notifications' => false]);

    $this->actingAs($admin)
        ->post(route('admin-moderation.resolve', $report), [
            'resolution_note' => 'Handled.',
        ])
        ->assertRedirect();

    expect($reporter->activityEvents()->where('type', 'moderation_decision')->exists())->toBeFalse();
});

test('admins can retry and delete report exports', function () {
    Storage::fake('local');

    $admin = User::factory()->admin()->create();
    $export = ReportExport::factory()->create([
        'user_id' => $admin->id,
        'status' => 'failed',
        'error' => 'Storage unavailable',
    ]);

    $this->actingAs($admin)
        ->post(route('admin-reports.exports.retry', $export))
        ->assertRedirect();

    $export->refresh();

    expect($export->error)->toBeNull()
        ->and($export->status->value)->toBe('completed');

    $this->actingAs($admin)
        ->delete(route('admin-reports.exports.destroy', $export))
        ->assertRedirect();

    expect(ReportExport::query()->find($export->id))->toBeNull();
});

test('admins can manage reference data records', function () {
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)
        ->get(route('admin-reference-data.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin-reference-data')
            ->has('countries'));

    $this->actingAs($admin)
        ->post(route('admin-reference-data.store', 'countries'), [
            'name' => 'Rwanda',
            'iso2' => 'rw',
            'iso3' => 'rwa',
            'is_active' => true,
        ])
        ->assertRedirect();

    $country = Country::query()->where('iso2', 'RW')->firstOrFail();

    expect($country->name)->toBe('Rwanda');

    $this->actingAs($admin)
        ->patch(route('admin-reference-data.update', ['type' => 'countries', 'id' => $country->id]), [
            'name' => 'Republic of Rwanda',
            'iso2' => 'RW',
            'iso3' => 'RWA',
            'is_active' => false,
        ])
        ->assertRedirect();

    expect($country->refresh())
        ->name->toBe('Republic of Rwanda')
        ->is_active->toBeFalse();

    $this->actingAs($admin)
        ->post(route('admin-reference-data.store', 'study-levels'), [
            'name' => 'Postgraduate Diploma',
            'sort_order' => 4,
        ])
        ->assertRedirect();

    $level = StudyLevel::query()->where('name', 'Postgraduate Diploma')->firstOrFail();

    expect($level->slug)->toBe('postgraduate-diploma');

    $scholarship = Scholarship::factory()->create();
    $scholarship->studyLevels()->attach($level);

    $this->actingAs($admin)
        ->delete(route('admin-reference-data.destroy', ['type' => 'study-levels', 'id' => $level->id]))
        ->assertRedirect();

    expect(StudyLevel::query()->find($level->id))->not->toBeNull();

    $this->actingAs($admin)
        ->delete(route('admin-reference-data.destroy', ['type' => 'countries', 'id' => $country->id]))
        ->assertRedirect();

    expect(Country::query()->find($country->id))->toBeNull();
});

test('admins can manage public content and builder templates', function () {
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)
        ->get(route('admin-content.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin-content')
            ->has('testimonials')
            ->has('builderTemplates'));

    $this->actingAs($admin)
        ->post(route('admin-content.store', 'testimonials'), [
            'quote' => 'Scholarly helped me win a scholarship.',
            'author_name' => 'Amina Yusuf',
            'tone' => 'gold',
            'is_published' => true,
            'sort_order' => 1,
        ])
        ->assertRedirect();

    $testimonial = Testimonial::query()->latest('id')->firstOrFail();

    expect($testimonial->initials)->not->toBe('')
        ->and($testimonial->is_published)->toBeTrue();

    $this->actingAs($admin)
        ->post(route('admin-content.toggle', ['type' => 'testimonials', 'id' => $testimonial->id]))
        ->assertRedirect();

    expect($testimonial->refresh()->is_published)->toBeFalse();

    $this->actingAs($admin)
        ->patch(route('admin-content.update', ['type' => 'testimonials', 'id' => $testimonial->id]), [
            'quote' => 'Updated quote.',
            'author_name' => 'Amina Yusuf',
            'tone' => 'blue',
            'is_published' => true,
        ])
        ->assertRedirect();

    expect($testimonial->refresh()->quote)->toBe('Updated quote.');

    $this->actingAs($admin)
        ->post(route('admin-content.store', 'impact-stats'), [
            'key' => 'scholarships_won',
            'label' => 'Scholarships won',
            'value' => 120,
            'icon' => 'book',
        ])
        ->assertRedirect();

    expect(ImpactStat::query()->where('key', 'scholarships_won')->exists())->toBeTrue();

    $this->actingAs($admin)
        ->post(route('admin-content.store', 'content-blocks'), [
            'type' => 'feature',
            'title' => 'Application tracker',
            'tone' => 'teal',
        ])
        ->assertRedirect();

    expect(ContentBlock::query()->where('title', 'Application tracker')->exists())->toBeTrue();

    $this->actingAs($admin)
        ->post(route('admin-content.store', 'builder-templates'), [
            'type' => 'cv',
            'name' => 'Research CV',
            'description' => 'A template for research-focused CVs.',
            'accent' => 'teal',
            'sections' => [
                ['key' => 'profile', 'title' => 'Profile'],
            ],
            'is_recommended' => true,
        ])
        ->assertRedirect();

    $template = BuilderTemplate::query()->where('name', 'Research CV')->firstOrFail();

    expect($template->slug)->toBe('research-cv')
        ->and($template->sections)->toHaveCount(1);

    $this->actingAs($admin)
        ->delete(route('admin-content.destroy', ['type' => 'builder-templates', 'id' => $template->id]))
        ->assertRedirect();

    expect(BuilderTemplate::query()->find($template->id))->toBeNull();

    $this->actingAs($admin)
        ->delete(route('admin-content.destroy', ['type' => 'testimonials', 'id' => $testimonial->id]))
        ->assertRedirect();

    expect(Testimonial::query()->find($testimonial->id))->toBeNull();
});

test('admins can browse and filter the audit log', function () {
    $admin = User::factory()->admin()->create(['name' => 'Sarah Admin']);
    AdminAuditLog::factory()->create([
        'admin_id' => $admin->id,
        'action' => 'scholarship.archived',
        'description' => 'Archived a stale scholarship.',
    ]);

    $this->actingAs($admin)
        ->get(route('admin-activity.index', ['action' => 'scholarship.archived']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin-activity')
            ->has('logs.data', 1)
            ->where('logs.data.0.admin', 'Sarah Admin')
            ->where('stats.total', 1));
});

test('retention and digest commands respect platform settings', function () {
    $admin = User::factory()->admin()->create();
    $old = Application::factory()->create([
        'status' => ApplicationStatus::Rejected,
    ]);

    DB::table('applications')->where('id', $old->id)->update([
        'updated_at' => now()->subMonths(30),
    ]);

    $this->artisan('platform:prune-application-data')->assertSuccessful();

    expect(Application::withTrashed()->find($old->id)?->trashed())->toBeTrue();

    PlatformSettings::setMany(['weekly_platform_digest' => false]);
    $this->artisan('platform:send-weekly-digest')->assertSuccessful();

    expect($admin->activityEvents()->where('type', 'weekly_platform_digest')->exists())->toBeFalse();

    PlatformSettings::setMany(['weekly_platform_digest' => true]);
    $this->artisan('platform:send-weekly-digest')->assertSuccessful();

    expect($admin->activityEvents()->where('type', 'weekly_platform_digest')->exists())->toBeTrue();
});

test('admins can delete a non-admin user', function () {
    $admin = User::factory()->admin()->create();
    $student = User::factory()->create();

    $this->actingAs($admin)
        ->delete(route('admin-users.destroy', $student))
        ->assertRedirect(route('admin-users.index'));

    expect(User::query()->find($student->id))->toBeNull()
        ->and(AdminAuditLog::query()->where('action', 'user.deleted')->exists())->toBeTrue();
});
