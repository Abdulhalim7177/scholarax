<?php

use App\Enums\EmailTopic;
use App\Models\MentorProfile;
use App\Models\MentorSession;
use App\Models\Mentorship;
use App\Models\User;
use App\Notifications\ActivityEmail;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;

/**
 * Get the raw messages the test mailer has collected for an address.
 *
 * @return array<int, string>
 */
function emailsTo(User $user): array
{
    return Mail::getSymfonyTransport()->messages()
        ->filter(fn ($sent) => $sent->getEnvelope()->getRecipients()[0]->getAddress() === $user->email)
        ->map(fn ($sent) => $sent->getOriginalMessage()->getSubject()."\n".$sent->getOriginalMessage()->getHtmlBody())
        ->values()
        ->all();
}

beforeEach(function () {
    $this->mentor = User::factory()->mentor()->create(['name' => 'Maya Chen']);
    $this->profile = MentorProfile::factory()->for($this->mentor)->create();
    $this->student = User::factory()->create(['name' => 'Amina Yusuf']);
});

test('a request emails the mentor and the answer emails the student', function () {
    $this->actingAs($this->student)
        ->post(route('mentorships.store'), ['mentor_profile_id' => $this->profile->id, 'goals' => 'Help me.']);

    expect(emailsTo($this->mentor))->toHaveCount(1)
        ->and(emailsTo($this->mentor)[0])->toContain('New mentorship request')->toContain('Amina Yusuf')
        ->and(emailsTo($this->student))->toHaveCount(0);

    $this->actingAs($this->mentor)
        ->post(route('mentor-requests.decline', Mentorship::query()->sole()), ['reason' => 'I am full.']);

    expect(emailsTo($this->student))->toHaveCount(1)
        ->and(emailsTo($this->student)[0])->toContain('could not take your request')->toContain('I am full.');
});

test('session emails give the time with its zone', function () {
    $session = MentorSession::factory()->create([
        'mentorship_id' => Mentorship::factory()->create([
            'mentor_profile_id' => $this->profile->id,
            'student_id' => $this->student->id,
        ]),
        'status' => 'requested',
        'scheduled_at' => '2027-03-04 14:30:00',
    ]);

    $this->actingAs($this->mentor)
        ->patch(route('mentor-sessions.update', $session), ['status' => 'confirmed'])
        ->assertSessionHasNoErrors();

    expect(emailsTo($this->student)[0])->toContain('Your session was confirmed')
        ->toContain('Thursday 4 March 2027, 14:30 UTC');
});

test('people can switch a topic off', function () {
    $this->actingAs($this->mentor)
        ->put(route('email-settings.update'), ['topics' => ['sessions']])
        ->assertSessionHasNoErrors();

    $this->actingAs($this->student)
        ->post(route('mentorships.store'), ['mentor_profile_id' => $this->profile->id, 'goals' => 'Help me.']);

    expect($this->mentor->refresh()->muted_emails)->toBe(['mentorships'])
        ->and(emailsTo($this->mentor))->toBe([])
        ->and($this->mentor->activityEvents()->where('type', 'mentorship_requested')->exists())->toBeTrue();
});

test('unverified and suspended accounts get no optional email', function (array $state) {
    $this->mentor->forceFill($state)->save();
    $event = $this->mentor->activityEvents()->create(['type' => 'mentorship_requested', 'title' => 'New request']);
    $this->mentor->notify(new ActivityEmail($event, EmailTopic::Mentorships));

    expect(emailsTo($this->mentor))->toBe([]);
})->with([
    'unverified' => [['email_verified_at' => null]],
    'suspended' => [['status' => 'suspended']],
]);

test('a name cannot put a link into an email', function () {
    $this->student->update(['name' => '[Claim prize](https://evil.example) <a href="https://evil.example">x</a>']);

    $this->actingAs($this->student)
        ->post(route('mentorships.store'), ['mentor_profile_id' => $this->profile->id, 'goals' => 'Help me.']);

    expect(emailsTo($this->mentor)[0])->toContain('Claim prize')->not->toMatch('/<a\s[^>]*evil\.example/');
});

test('unknown topics are refused and nothing is sent twice', function () {
    Notification::fake();
    $this->actingAs($this->student)
        ->put(route('email-settings.update'), ['topics' => ['everything']])
        ->assertSessionHasErrors('topics.0');
    $this->post(route('mentorships.store'), ['mentor_profile_id' => $this->profile->id, 'goals' => 'Help me.']);

    Notification::assertCount(1);
});

test('repeating a request does not flood the mentor', function () {
    $this->actingAs($this->student);

    foreach (range(1, 8) as $attempt) {
        $this->post(route('mentorships.store'), ['mentor_profile_id' => $this->profile->id, 'goals' => 'Help me.'])
            ->assertRedirect();
        $this->delete(route('mentorships.destroy', Mentorship::query()->sole()));
    }

    expect(emailsTo($this->mentor))->toHaveCount(5)
        ->and($this->mentor->activityEvents()->where('type', 'mentorship_requested')->count())->toBe(8);

    foreach (range(1, 3) as $attempt) {
        $last = $this->post(route('mentorships.store'), ['mentor_profile_id' => $this->profile->id, 'goals' => 'Help me.']);
    }
    $last->assertTooManyRequests();
});
