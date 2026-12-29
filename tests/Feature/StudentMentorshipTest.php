<?php

use App\Enums\ApplicationDocumentStatus;
use App\Enums\DocumentReviewStatus;
use App\Enums\MentorSessionStatus;
use App\Enums\MentorshipStatus;
use App\Models\Application;
use App\Models\ApplicationDocument;
use App\Models\ContentReport;
use App\Models\DocumentReview;
use App\Models\MentorMessage;
use App\Models\MentorProfile;
use App\Models\MentorReview;
use App\Models\MentorSession;
use App\Models\Mentorship;
use App\Models\Scholarship;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->student = User::factory()->create();
    $this->mentor = User::factory()->mentor()->create();
    $this->profile = MentorProfile::factory()->create(['user_id' => $this->mentor->id]);
    $this->mentorship = Mentorship::factory()->create([
        'mentor_profile_id' => $this->profile->id,
        'student_id' => $this->student->id,
    ]);
});

test('students see their mentorships and sessions', function () {
    MentorSession::factory()->create(['mentorship_id' => $this->mentorship->id, 'topic' => 'Essay plan']);
    Mentorship::factory()->create();

    $this->actingAs($this->student)
        ->get('/mentorships')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('my-mentors')
            ->has('mentorships', 1)
            ->where('mentorships.0.sessions.0.topic', 'Essay plan')
            ->where('mentorships.0.canReview', false));
});

test('students and mentors can exchange messages', function () {
    $this->actingAs($this->student)
        ->post('/messages', ['mentorship_id' => $this->mentorship->id, 'body' => 'Hello'])
        ->assertRedirect();

    $message = MentorMessage::query()->sole();
    expect($message->recipient_id)->toBe($this->mentor->id);

    $this->actingAs($this->mentor)
        ->get('/mentor-dashboard')
        ->assertInertia(fn (Assert $page) => $page->where('unreadMessages', 1));

    $this->actingAs($this->mentor)->get('/mentor-messages')->assertOk();
    expect($message->refresh()->read_at)->not->toBeNull();
});

test('opening a student conversation marks only received messages as read', function () {
    $received = MentorMessage::factory()->create([
        'mentorship_id' => $this->mentorship->id,
        'sender_id' => $this->mentor->id,
        'recipient_id' => $this->student->id,
    ]);
    $sent = MentorMessage::factory()->create([
        'mentorship_id' => $this->mentorship->id,
        'sender_id' => $this->student->id,
        'recipient_id' => $this->mentor->id,
    ]);

    $this->actingAs($this->student)
        ->get('/messages')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('messages')->has('thread', 2));

    expect($received->refresh()->read_at)->not->toBeNull()
        ->and($sent->refresh()->read_at)->toBeNull();
});

test('students cannot message through another students mentorship', function () {
    $this->actingAs(User::factory()->create())
        ->post('/messages', ['mentorship_id' => $this->mentorship->id, 'body' => 'Hi'])
        ->assertSessionHasErrors('mentorship_id');

    expect(MentorMessage::query()->count())->toBe(0);
});

test('ending a mentorship cancels its sessions and stops messages', function () {
    $session = MentorSession::factory()->create(['mentorship_id' => $this->mentorship->id]);

    $this->actingAs($this->student)
        ->delete("/mentorships/{$this->mentorship->id}")
        ->assertRedirect();

    expect($this->mentorship->refresh()->status)->toBe(MentorshipStatus::Cancelled)
        ->and($session->refresh()->status)->toBe(MentorSessionStatus::Cancelled);

    $this->actingAs($this->student)
        ->post('/messages', ['mentorship_id' => $this->mentorship->id, 'body' => 'Hi'])
        ->assertSessionHasErrors('body');
    $this->actingAs($this->mentor)
        ->post('/mentor-messages', ['mentorship_id' => $this->mentorship->id, 'body' => 'Hi'])
        ->assertSessionHasErrors('body');
});

test('an ended mentorship can be requested again', function () {
    $this->mentorship->changeStatus(MentorshipStatus::Cancelled);

    $this->actingAs($this->student)
        ->post('/mentorships', ['mentor_profile_id' => $this->profile->id, 'goals' => 'Round two'])
        ->assertSessionHasNoErrors();

    expect(Mentorship::query()->count())->toBe(1)
        ->and($this->mentorship->refresh()->status)->toBe(MentorshipStatus::Requested)
        ->and($this->mentorship->ended_at)->toBeNull();
});

test('suspended mentors cannot be found or requested', function () {
    $suspended = MentorProfile::factory()->create(['user_id' => User::factory()->mentor()->suspended()]);

    $this->actingAs($this->student)
        ->post('/mentorships', ['mentor_profile_id' => $suspended->id])
        ->assertSessionHasErrors('mentor_profile_id');
    $this->actingAs($this->student)->get("/mentors/{$suspended->id}")->assertForbidden();
});

test('only the student can cancel an upcoming session', function () {
    $session = MentorSession::factory()->create(['mentorship_id' => $this->mentorship->id]);

    $this->actingAs(User::factory()->create())
        ->patch("/mentorship-sessions/{$session->id}/cancel")
        ->assertForbidden();
    $this->actingAs($this->student)
        ->patch("/mentorship-sessions/{$session->id}/cancel")
        ->assertSessionHasNoErrors();
    expect($session->refresh()->status)->toBe(MentorSessionStatus::Cancelled);

    $this->actingAs($this->student)
        ->patch("/mentorship-sessions/{$session->id}/cancel")
        ->assertSessionHasErrors('session');
});

test('session times with an offset are stored in the app timezone', function () {
    $day = now()->addDays(3)->format('Y-m-d');

    $this->actingAs($this->student)
        ->post("/mentorships/{$this->mentorship->id}/sessions", [
            'topic' => 'Interview prep',
            'scheduled_at' => "{$day}T15:00:00+03:00",
            'duration_minutes' => 45,
        ])
        ->assertSessionHasNoErrors();

    expect(MentorSession::query()->sole()->scheduled_at->format('Y-m-d H:i'))->toBe("{$day} 12:00");
});

test('a mentor can be rated only after a completed session', function () {
    $url = "/mentorships/{$this->mentorship->id}/review";

    $this->actingAs($this->student)->post($url, ['rating' => 5])->assertForbidden();

    MentorSession::factory()->completed()->create(['mentorship_id' => $this->mentorship->id]);
    $this->actingAs($this->student)->post($url, ['rating' => 6])->assertSessionHasErrors('rating');
    $this->actingAs($this->student)->post($url, ['rating' => 4, 'comment' => 'Clear advice'])->assertSessionHasNoErrors();

    $profile = $this->profile->refresh();
    expect((float) $profile->rating_avg)->toBe(4.0)
        ->and($profile->reviews_count)->toBe(1)
        ->and($profile->sessions_count)->toBe(1);
});

test('editing a rating does not republish a moderated review', function () {
    MentorSession::factory()->completed()->create(['mentorship_id' => $this->mentorship->id]);
    $review = MentorReview::factory()->unpublished()->create([
        'mentorship_id' => $this->mentorship->id,
        'student_id' => $this->student->id,
        'mentor_profile_id' => $this->profile->id,
    ]);

    $this->actingAs($this->student)
        ->post("/mentorships/{$this->mentorship->id}/review", ['rating' => 1])
        ->assertSessionHasNoErrors();

    expect($review->refresh()->is_published)->toBeFalse()->and($review->rating)->toBe(1);
});

test('a document can be sent for review and the feedback reaches the student', function () {
    Storage::fake('local');
    $application = Application::factory()->create(['student_id' => $this->student->id]);
    $document = ApplicationDocument::factory()->create(['application_id' => $application->id]);
    $url = "/applications/{$application->id}/documents/{$document->id}/reviews";
    $payload = ['mentorship_id' => $this->mentorship->id];

    $this->actingAs($this->student)->post($url, $payload)->assertSessionHasErrors('mentorship_id');

    // The UI spoofs PATCH because browsers only send files with POST.
    $this->actingAs($this->student)
        ->post("/applications/{$application->id}/documents/{$document->id}", [
            '_method' => 'patch',
            'file' => UploadedFile::fake()->create('cv.pdf', 20, 'application/pdf'),
        ])
        ->assertSessionHasNoErrors();

    $this->actingAs($this->student)->post($url, $payload)->assertSessionHasNoErrors();
    $this->actingAs($this->student)->post($url, $payload)->assertSessionHasErrors('mentorship_id');

    $review = DocumentReview::query()->sole();
    expect($document->refresh()->status)->toBe(ApplicationDocumentStatus::Submitted);

    $this->actingAs($this->mentor)
        ->get('/mentor-review-queue')
        ->assertInertia(fn (Assert $page) => $page
            ->where('items.0.documentUrl', route('application-documents.download', [$application, $document])));
    $this->actingAs($this->mentor)
        ->get("/applications/{$application->id}/documents/{$document->id}/download")
        ->assertOk();
    $this->actingAs($this->mentor)
        ->patch("/mentor-review-queue/{$review->id}", [
            'action' => 'complete',
            'decision' => 'request_changes',
            'feedback' => 'Lead with your research.',
        ])
        ->assertSessionHasNoErrors();

    $this->actingAs($this->student)
        ->get("/applications/{$application->id}")
        ->assertInertia(fn (Assert $page) => $page
            ->where('application.documents.0.reviews.0.feedback', 'Lead with your research.'));

    $this->actingAs($this->student)->post($url, $payload)->assertSessionHasNoErrors();
    expect($review->refresh()->status)->toBe(DocumentReviewStatus::Pending);
});

test('students cannot approve their own documents', function () {
    $application = Application::factory()->create(['student_id' => $this->student->id]);
    $document = ApplicationDocument::factory()->create(['application_id' => $application->id]);

    $this->actingAs($this->student)
        ->patch("/applications/{$application->id}/documents/{$document->id}", ['status' => 'approved'])
        ->assertSessionHasErrors('status');
});

test('mentors can pause and complete but not reopen a mentorship the learner ended', function () {
    $url = "/mentor-learners/{$this->mentorship->id}";

    $this->actingAs($this->mentor)->patch($url, ['status' => 'paused'])->assertSessionHasNoErrors();
    expect($this->mentorship->refresh()->status)->toBe(MentorshipStatus::Paused);

    $this->mentorship->changeStatus(MentorshipStatus::Cancelled);
    $this->actingAs($this->mentor)->patch($url, ['status' => 'active'])->assertSessionHasErrors('status');
});

test('closed sessions cannot be reopened by the mentor', function () {
    $session = MentorSession::factory()->completed()->create(['mentorship_id' => $this->mentorship->id]);

    $this->actingAs($this->mentor)
        ->patch("/mentor-sessions/{$session->id}", ['status' => 'confirmed'])
        ->assertSessionHasErrors('status');
});

test('members can report content they can see, once', function () {
    $scholarship = Scholarship::factory()->create();
    $payload = ['type' => 'scholarship', 'id' => $scholarship->id, 'reason' => 'spam'];

    $this->actingAs($this->student)->post('/content-reports', $payload)->assertSessionHasNoErrors();
    $this->actingAs($this->student)->post('/content-reports', $payload)->assertSessionHasNoErrors();
    expect(ContentReport::query()->count())->toBe(1);

    $message = MentorMessage::factory()->create();
    $this->actingAs($this->student)
        ->post('/content-reports', ['type' => 'message', 'id' => $message->id, 'reason' => 'spam'])
        ->assertNotFound();
});

test('administrators can open a reported mentor review in moderation', function () {
    $review = MentorReview::factory()->create(['mentor_profile_id' => $this->profile->id]);
    ContentReport::factory()->create([
        'reportable_type' => $review->getMorphClass(),
        'reportable_id' => $review->id,
    ]);

    $this->actingAs(User::factory()->admin()->create())
        ->get('/admin-moderation')
        ->assertOk()
        ->assertSee('Mentor review');
});
