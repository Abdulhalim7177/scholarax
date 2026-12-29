<?php

use App\Enums\LinkResult;
use App\Models\Application;
use App\Models\ContentReport;
use App\Models\FieldOfStudy;
use App\Models\MentorProfile;
use App\Models\Mentorship;
use App\Models\Scholarship;
use App\Models\StudyLevel;
use App\Models\User;
use App\Support\LinkChecker;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * Build a link checker that answers name lookups from a list instead of the network.
 *
 * @param  array<string, list<string>>  $hosts
 */
function linkChecker(array $hosts): LinkChecker
{
    return new class($hosts) extends LinkChecker
    {
        /**
         * @param  array<string, list<string>>  $hosts
         */
        public function __construct(private array $hosts) {}

        /**
         * @return list<string>
         */
        protected function resolve(string $host): array
        {
            return $this->hosts[$host] ?? parent::resolve($host);
        }
    };
}

/**
 * Make every link check return the same result.
 */
function linksAre(LinkResult $result): void
{
    test()->mock(LinkChecker::class)->shouldReceive('check')->andReturn($result);
}

beforeEach(fn () => Http::preventStrayRequests());

test('admins see which live listings need checking, problems first', function () {
    $this->actingAs(User::factory()->admin()->create());
    Scholarship::factory()->create(['title' => 'Fresh']);
    Scholarship::factory()->draft()->create(['title' => 'Draft', 'checked_at' => null]);
    Scholarship::factory()->create(['title' => 'Old, due later', 'checked_at' => now()->subDays(61), 'deadline_at' => now()->addDays(50)]);
    Scholarship::factory()->create(['title' => 'Old, due soon', 'checked_at' => now()->subDays(61), 'deadline_at' => now()->addDays(5)]);
    Scholarship::factory()->create(['title' => 'Broken', 'link_problem' => 'The official page was not found.']);
    $reported = Scholarship::factory()->create(['title' => 'Reported']);
    ContentReport::factory()->create(['reportable_type' => $reported->getMorphClass(), 'reportable_id' => $reported->id]);

    $this->get(route('admin-scholarships.index', ['status' => 'recheck']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('stats.needsChecking', 4)
            ->where('scholarships.data', fn ($rows) => collect($rows)->pluck('title')->all()
                === ['Broken', 'Reported', 'Old, due soon', 'Old, due later'])
            ->where('scholarships.data.1.checkReasons', ['1 open report.']));
    $this->get(route('admin-dashboard'))
        ->assertInertia(fn (Assert $page) => $page->where('moderation.items.3.count', 4));
});

test('marking a listing as checked clears the warning everyone sees', function () {
    $scholarship = Scholarship::factory()->create([
        'checked_at' => now()->subDays(90),
        'link_problem' => 'The official page was not found.',
        'link_failures' => 3,
    ]);
    $student = User::factory()->create();
    $check = fn () => $this->actingAs($student)->get(route('scholarships.show', $scholarship));

    $check()->assertInertia(fn (Assert $page) => $page
        ->where('scholarship.check.isStale', true)
        ->where('scholarship.check.linkProblem', true));

    $this->actingAs(User::factory()->admin()->create())
        ->post(route('admin-scholarships.check', $scholarship))
        ->assertSessionHasNoErrors();

    $check()->assertInertia(fn (Assert $page) => $page
        ->where('scholarship.check.checkedOn', now()->format('j M Y'))
        ->where('scholarship.check.isStale', false)
        ->where('scholarship.check.linkProblem', false));
});

test('editing a listing keeps its check date but forgets problems with a replaced link', function () {
    $scholarship = Scholarship::factory()->create([
        'checked_at' => now()->subDays(90),
        'link_problem' => 'The official page was not found.',
    ]);
    $level = StudyLevel::factory()->create();
    $field = FieldOfStudy::factory()->create();
    $save = fn (string $url) => $this->actingAs(User::factory()->admin()->create())
        ->patch(route('admin-scholarships.update', $scholarship), [
            'title' => 'New title',
            'provider' => 'Provider',
            'description' => 'Text',
            'funding_type' => 'partial',
            'deadline_at' => now()->addMonth()->format('Y-m-d'),
            'application_url' => $url,
            'status' => 'live',
            'study_level_ids' => [$level->id],
            'field_of_study_ids' => [$field->id],
        ]);

    $save($scholarship->application_url)->assertSessionHasNoErrors();
    expect($scholarship->refresh()->link_problem)->not->toBeNull();

    $save('ftp://example.com/file')->assertSessionHasErrors('application_url');
    $save('https://example.com/new')->assertSessionHasNoErrors();
    expect($scholarship->refresh()->link_problem)->toBeNull()
        ->and($scholarship->isStale())->toBeTrue();
});

test('mentors see the state of the listings their learners apply to', function () {
    $mentor = User::factory()->mentor()->create();
    $mentorship = Mentorship::factory()->create(['mentor_profile_id' => MentorProfile::factory()->for($mentor)->create()->id]);
    $scholarship = Scholarship::factory()->create(['checked_at' => null]);
    Application::factory()->create(['student_id' => $mentorship->student_id, 'scholarship_id' => $scholarship->id]);

    $this->actingAs($mentor)
        ->get(route('mentor-learners.show', $mentorship))
        ->assertInertia(fn (Assert $page) => $page
            ->where('applications.0.scholarshipUrl', '/scholarships/'.$scholarship->slug)
            ->where('applications.0.check.isStale', true));
});

test('a missing page is flagged at once and a silent site on the second failure', function () {
    $scholarship = Scholarship::factory()->create();
    $updatedAt = $scholarship->updated_at;
    $this->travel(1)->hours();

    linksAre(LinkResult::Unreachable);
    $this->artisan('platform:check-scholarship-links')->assertSuccessful();
    expect($scholarship->refresh()->link_problem)->toBeNull()
        ->and($scholarship->updated_at->equalTo($updatedAt))->toBeTrue();

    $this->travel(1)->days();
    $this->artisan('platform:check-scholarship-links');
    expect($scholarship->refresh()->link_problem)->toBe('The official site is not responding.');

    $this->travel(1)->days();
    linksAre(LinkResult::Working);
    $this->artisan('platform:check-scholarship-links');
    expect($scholarship->refresh()->link_problem)->toBeNull();

    // A working link is left alone for a week.
    $this->travel(2)->days();
    linksAre(LinkResult::Missing);
    $this->artisan('platform:check-scholarship-links');
    expect($scholarship->refresh()->link_problem)->toBeNull();
    $this->travel(5)->days();
    $this->artisan('platform:check-scholarship-links');
    expect($scholarship->refresh()->link_problem)->toBe('The official page was not found.');
});

test('losing our own connection does not flag every listing', function () {
    Scholarship::factory()->count(3)->create(['link_failures' => 1]);
    linksAre(LinkResult::Unreachable);

    $this->artisan('platform:check-scholarship-links')->assertFailed();

    expect(Scholarship::query()->whereNotNull('link_problem')->count())->toBe(0);
});

test('one link that breaks the checker does not stop the others', function () {
    $bad = Scholarship::factory()->create(['application_url' => 'https://bad.example']);
    $gone = Scholarship::factory()->create(['application_url' => 'https://gone.example']);
    $checker = $this->mock(LinkChecker::class);
    $checker->shouldReceive('check')->with('https://bad.example')->andThrow(new RuntimeException('Unexpected'));
    $checker->shouldReceive('check')->with('https://gone.example')->andReturn(LinkResult::Missing);

    $this->artisan('platform:check-scholarship-links')->assertSuccessful();

    expect($bad->refresh()->link_failures)->toBe(1)
        ->and($gone->refresh()->link_problem)->toBe('The official page was not found.');
});

test('a redirect to an empty host is refused', function () {
    Http::fake(['*' => Http::response('', 302, ['Location' => 'http://./'])]);

    expect(linkChecker(['example.com' => ['93.184.215.14']])->check('https://example.com/page'))->toBe(LinkResult::Refused);
});

test('page responses are understood', function (int $status, LinkResult $expected) {
    Http::fake(['*' => Http::response('', $status)]);

    expect(linkChecker(['example.com' => ['93.184.215.14']])->check('https://example.com/page'))->toBe($expected);
})->with([
    [200, LinkResult::Working],
    [404, LinkResult::Missing],
    [410, LinkResult::Missing],
    [403, LinkResult::Unknown],
    [429, LinkResult::Unknown],
    [503, LinkResult::Unknown],
    [500, LinkResult::Unreachable],
]);

test('redirects are followed to the final page', function () {
    Http::fake([
        'https://example.com/old' => Http::response('', 301, ['Location' => '/new']),
        'https://example.com/new' => Http::response('', 404),
    ]);

    expect(linkChecker(['example.com' => ['93.184.215.14']])->check('https://example.com/old'))->toBe(LinkResult::Missing);
});

test('addresses inside a private network are never opened', function (string $url) {
    Http::fake();

    expect(linkChecker(['intranet.example' => ['10.0.0.5'], 'mixed.example' => ['93.184.215.14', '127.0.0.1']])->check($url))
        ->toBe(LinkResult::Refused);
    Http::assertNothingSent();
})->with([
    'http://127.0.0.1/',
    'http://169.254.169.254/latest/meta-data/',
    'http://[::1]/',
    'http://intranet.example/',
    'http://INTRANET.example./',
    'http://intranet%2eexample/',
    'http://①②⑦.0.0.1/',
    'http://mixed.example/',
    'http://[::ffff:127.0.0.1]/',
    'file:///etc/passwd',
]);

test('the name that is looked up is the name that is opened', function () {
    Http::fake(['*' => Http::response('')]);

    expect(linkChecker(['xn--bcher-kva.example' => ['93.184.215.14']])->check('https://Bücher.example./page'))
        ->toBe(LinkResult::Working);
    Http::assertSent(fn ($request) => $request->url() === 'https://xn--bcher-kva.example/page');
});

test('unusual ports are left for a person to check', function () {
    Http::fake();

    expect(linkChecker([])->check('https://93.184.215.14:8443/'))->toBe(LinkResult::Unknown);
    Http::assertNothingSent();
});

test('a public page cannot redirect the check into a private network', function () {
    Http::fake(['https://example.com/*' => Http::response('', 302, ['Location' => 'http://169.254.169.254/'])]);

    expect(linkChecker(['example.com' => ['93.184.215.14']])->check('https://example.com/page'))->toBe(LinkResult::Refused);
    Http::assertSentCount(1);
});
