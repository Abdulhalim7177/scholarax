<?php

use App\Models\ActivityEvent;
use App\Models\Application;
use App\Models\Scholarship;
use App\Models\User;
use App\Support\ActivityLogger;
use App\Support\PlatformSettings;
use Inertia\Testing\AssertableInertia as Assert;

test('notifications lists the signed in user activity', function () {
    $user = User::factory()->create();
    $other = User::factory()->create();

    ActivityEvent::factory()->create([
        'user_id' => $user->id,
        'title' => 'Scholarship saved',
    ]);
    ActivityEvent::factory()->create([
        'user_id' => $other->id,
        'title' => 'Someone else activity',
    ]);

    $this->actingAs($user)
        ->get('/notifications')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('notifications')
            ->has('notifications.data', 1)
            ->where('notifications.data.0.title', 'Scholarship saved'));
});

test('guests cannot view notifications', function () {
    $this->get('/notifications')->assertRedirect('/login');
});

test('opening a notification marks it as read and leads to its subject', function () {
    $student = User::factory()->create();
    $application = Application::factory()->create(['student_id' => $student->id]);
    $event = ActivityLogger::log($student, 'application_status_changed', 'Updated', null, $application);

    $this->actingAs($student)
        ->get('/notifications')
        ->assertInertia(fn (Assert $page) => $page
            ->where('unreadNotifications', 1)
            ->where('notifications.data.0.isRead', false)
            ->where('notifications.data.0.hasTarget', true));

    $this->actingAs(User::factory()->create())->patch("/notifications/{$event->id}")->assertNotFound();
    $this->actingAs($student)
        ->patch("/notifications/{$event->id}")
        ->assertRedirect("/applications/{$application->id}");
    expect($event->refresh()->read_at)->not->toBeNull();
});

test('all notifications can be marked as read without touching other users', function () {
    $student = User::factory()->create();
    $other = User::factory()->create();
    ActivityLogger::log($student, 'sample', 'One');
    ActivityLogger::log($other, 'sample', 'Two');

    $this->actingAs($student)->patch('/notifications')->assertRedirect();

    expect($student->activityEvents()->whereNull('read_at')->count())->toBe(0)
        ->and($other->activityEvents()->whereNull('read_at')->count())->toBe(1);
});

test('actions people take themselves are not counted as unread', function () {
    $student = User::factory()->create();
    $this->actingAs($student);

    expect(ActivityLogger::log($student, 'sample', 'Mine')->read_at)->not->toBeNull();
});

test('administrators are alerted about new reports only while the setting is on', function () {
    $admin = User::factory()->admin()->create();
    $student = User::factory()->create();
    $report = fn (Scholarship $scholarship) => $this->actingAs($student)->post('/content-reports', [
        'type' => 'scholarship',
        'id' => $scholarship->id,
        'reason' => 'spam',
    ])->assertSessionHasNoErrors();

    $report(Scholarship::factory()->create());
    expect($admin->activityEvents()->where('type', 'content_reported')->count())->toBe(1);

    PlatformSettings::setMany(['report_notifications' => false]);
    $report(Scholarship::factory()->create());
    expect($admin->activityEvents()->where('type', 'content_reported')->count())->toBe(1);
});
