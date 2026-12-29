<?php

use App\Enums\MentorshipStatus;
use App\Enums\VerificationStatus;
use App\Models\Application;
use App\Models\MentorProfile;
use App\Models\Mentorship;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->mentor = User::factory()->mentor()->create();
    $this->profile = MentorProfile::factory()->for($this->mentor)->create();
    $this->student = User::factory()->create();
    $this->mentorship = Mentorship::factory()->requested()->create([
        'mentor_profile_id' => $this->profile->id,
        'student_id' => $this->student->id,
    ]);
});

test('a waiting request shows the mentor only the name and goals', function () {
    Application::factory()->create(['student_id' => $this->student->id]);

    $this->actingAs($this->mentor)
        ->get(route('mentor-learners'))
        ->assertDontSee($this->student->email)
        ->assertInertia(fn (Assert $page) => $page
            ->has('learners', 0)
            ->has('requests', 1)
            ->where('requests.0.name', $this->student->name)
            ->missing('requests.0.email'));
    $this->get(route('mentor-learners.show', $this->mentorship))->assertRedirect(route('mentor-learners'));
    $this->get(route('mentor-messages'))->assertInertia(fn (Assert $page) => $page->has('conversations', 0));
    $this->get(route('mentor-dashboard'))->assertInertia(fn (Assert $page) => $page
        ->where('stats.requests', 1)
        ->where('impact.learnersSupported', 0));
    $this->patch(route('mentor-learners.update', $this->mentorship), ['status' => 'active'])->assertSessionHasErrors('status');
    $this->post(route('mentor-messages.store'), ['mentorship_id' => $this->mentorship->id, 'body' => 'Hello']);

    expect($this->mentorship->messages()->count())->toBe(0)
        ->and(Mentorship::isCurrentBetween($this->mentor, $this->student->id))->toBeFalse()
        ->and($this->mentorship->refresh()->status)->toBe(MentorshipStatus::Requested);
});

test('a student cannot book a session or send messages before being accepted', function () {
    $this->actingAs($this->student)
        ->post(route('student-sessions.store', $this->mentorship), [
            'topic' => 'Essay',
            'scheduled_at' => now()->addDay()->toIso8601String(),
            'duration_minutes' => 30,
        ])
        ->assertForbidden();

    $this->get('/messages')->assertInertia(fn (Assert $page) => $page->has('conversations', 0));
});

test('a mentor can accept a request once', function () {
    $this->actingAs($this->mentor)
        ->post(route('mentor-requests.accept', $this->mentorship))
        ->assertSessionHasNoErrors();

    expect($this->mentorship->refresh()->status)->toBe(MentorshipStatus::Active)
        ->and($this->mentorship->started_at)->not->toBeNull();
    $this->assertDatabaseHas('activity_events', ['user_id' => $this->student->id, 'type' => 'mentorship_accepted']);

    $this->post(route('mentor-requests.decline', $this->mentorship))->assertSessionHasErrors('request');

    expect($this->mentorship->refresh()->status)->toBe(MentorshipStatus::Active);
});

test('a declined student sees the reason and waits before asking again', function () {
    $this->actingAs($this->mentor)
        ->post(route('mentor-requests.decline', $this->mentorship), ['reason' => 'I am full until March.'])
        ->assertSessionHasNoErrors();

    $ask = fn () => $this->actingAs($this->student)
        ->post(route('mentorships.store'), ['mentor_profile_id' => $this->profile->id, 'goals' => 'Please.']);

    $this->actingAs($this->student)
        ->get(route('mentorships.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('mentorships.0.status', 'declined')
            ->where('mentorships.0.declineReason', 'I am full until March.')
            ->where('mentorships.0.canRestart', false));
    $this->delete(route('mentorships.destroy', $this->mentorship));
    $ask()->assertSessionHasErrors('mentor_profile_id');

    $this->travel(31)->days();
    $ask()->assertSessionHasNoErrors();

    expect($this->mentorship->refresh()->status)->toBe(MentorshipStatus::Requested)
        ->and($this->mentorship->decline_reason)->toBeNull();
});

test('a student can withdraw a request', function () {
    $this->actingAs($this->student)
        ->delete(route('mentorships.destroy', $this->mentorship))
        ->assertRedirect();

    $this->get(route('mentorships.index'))->assertInertia(fn (Assert $page) => $page->has('mentorships', 0));
    $this->actingAs($this->mentor)
        ->post(route('mentor-requests.accept', $this->mentorship))
        ->assertSessionHasErrors('request');

    expect($this->mentorship->refresh()->status)->toBe(MentorshipStatus::Cancelled);
});

test('only the requested mentor can answer, and only while approved', function () {
    $other = User::factory()->mentor()->create();
    MentorProfile::factory()->for($other)->create();

    $this->actingAs($other)->post(route('mentor-requests.accept', $this->mentorship))->assertNotFound();
    $this->actingAs($other)->post(route('mentor-requests.decline', $this->mentorship))->assertNotFound();
    $this->actingAs($this->student)->post(route('mentor-requests.accept', $this->mentorship))->assertForbidden();

    $this->profile->update(['verification_status' => VerificationStatus::Rejected, 'rejected_at' => now()]);
    $this->actingAs($this->mentor)
        ->post(route('mentor-requests.accept', $this->mentorship))
        ->assertSessionHasErrors('request');

    expect($this->mentorship->refresh()->status)->toBe(MentorshipStatus::Requested);
});
