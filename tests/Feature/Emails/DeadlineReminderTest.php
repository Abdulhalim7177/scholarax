<?php

use App\Enums\ApplicationStatus;
use App\Models\Application;
use App\Models\ApplicationTask;
use App\Models\Scholarship;
use App\Models\User;
use App\Notifications\DeadlineReminder;
use Illuminate\Support\Facades\Notification;

beforeEach(function () {
    Notification::fake();
    $this->travelTo('2027-01-01 07:00:00');
    $this->student = User::factory()->create();
    $this->application = fn (string $deadline, array $attributes = []) => Application::factory()->create([
        'student_id' => $this->student->id,
        'status' => ApplicationStatus::Draft,
        'deadline_at' => $deadline,
        ...$attributes,
    ]);
});

test('a student is reminded 14, 7 and 1 day before a deadline, once each', function () {
    ($this->application)('2027-01-16');
    $sentOn = [];

    foreach (range(1, 18) as $day) {
        $this->travelTo("2027-01-{$day} 07:00:00");
        $before = Notification::sent($this->student, DeadlineReminder::class)->count();
        $this->artisan('platform:send-deadline-reminders')->assertSuccessful();
        $this->artisan('platform:send-deadline-reminders')->assertSuccessful();

        if (Notification::sent($this->student, DeadlineReminder::class)->count() > $before) {
            $sentOn[] = $day;
        }
    }

    expect($sentOn)->toBe([2, 9, 15]);
    Notification::assertSentToTimes($this->student, DeadlineReminder::class, 3);
    expect($this->student->activityEvents()->where('type', 'deadline_reminder')->whereNull('read_at')->count())->toBe(3);
});

test('several deadlines arrive in one email', function () {
    $scholarship = Scholarship::factory()->create(['title' => 'Chevening']);
    $first = ($this->application)('2027-01-08', ['scholarship_id' => $scholarship->id]);
    ApplicationTask::factory()->create(['application_id' => $first->id, 'completed_at' => null]);
    ($this->application)('2027-01-02');

    $this->artisan('platform:send-deadline-reminders');

    Notification::assertSentToTimes($this->student, DeadlineReminder::class, 1);
    $mail = Notification::sent($this->student, DeadlineReminder::class)->first()->toMail($this->student);
    expect($mail->subject)->toBe('2 application deadlines are coming up')
        ->and((string) $mail->render())->toContain('Chevening is due in 7 days (8 January 2027). You have 1 task left.')
        ->toContain('due tomorrow')
        ->not->toContain('All your tasks are done');
});

test('a moved deadline is reminded about again', function () {
    $application = ($this->application)('2027-01-02');
    $this->artisan('platform:send-deadline-reminders');
    $application->refresh()->update(['deadline_at' => '2027-01-10']);
    $this->artisan('platform:send-deadline-reminders');

    Notification::assertSentToTimes($this->student, DeadlineReminder::class, 2);
});

test('finished, past, distant and suspended cases are left alone', function () {
    ($this->application)('2027-01-05', ['status' => ApplicationStatus::Submitted]);
    ($this->application)('2026-12-31');
    ($this->application)('2027-01-16');
    ($this->application)('2027-01-05')->delete();
    Application::factory()->create([
        'student_id' => User::factory()->suspended(),
        'status' => ApplicationStatus::Draft,
        'deadline_at' => '2027-01-05',
    ]);

    $this->artisan('platform:send-deadline-reminders');

    Notification::assertNothingSent();
});
