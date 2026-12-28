<?php

use App\Enums\UserRole;
use App\Models\Team;
use App\Models\TeamInvitation;
use App\Models\User;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;

test('unverified accounts are held at the verification page', function (string $path) {
    $user = User::factory()->unverified()->create(['role' => UserRole::Admin]);

    $this->actingAs($user)->get($path)->assertRedirect(route('verification.notice'));
})->with(['/dashboard', '/scholarships', '/admin-dashboard', '/mentor-dashboard', '/teams', '/settings/security']);

test('an unverified user can still correct a mistyped address', function () {
    Notification::fake();
    $user = User::factory()->unverified()->create();

    $this->actingAs($user)->get(route('profile.edit'))->assertOk();
    $this->actingAs($user)->get(route('verification.notice'))
        ->assertInertia(fn (Assert $page) => $page->where('email', $user->email));
    $this->patch(route('profile.update'), ['name' => $user->name, 'email' => 'right@example.com'])
        ->assertSessionHasNoErrors();

    Notification::assertSentTo($user, VerifyEmail::class);
});

test('a changed address is stored in lower case so the user can still log in', function () {
    Notification::fake();
    $user = User::factory()->create();

    $this->actingAs($user)->patch(route('profile.update'), [
        'name' => $user->name,
        'email' => 'Mixed.Case@Example.com',
    ])->assertSessionHasNoErrors();

    expect($user->refresh()->email)->toBe('mixed.case@example.com');

    $this->post(route('logout'));
    $this->post(route('login.store'), ['email' => 'Mixed.Case@Example.com', 'password' => 'password']);

    $this->assertAuthenticatedAs($user);
});

test('saving a profile without a new address sends no email', function () {
    Notification::fake();
    $user = User::factory()->create();

    $this->actingAs($user)->patch(route('profile.update'), ['name' => 'New Name', 'email' => strtoupper($user->email)]);

    Notification::assertNothingSent();
    expect($user->refresh()->email_verified_at)->not->toBeNull();
});

test('the profile form can be sent as a post with a spoofed method', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->post(route('profile.update'), ['_method' => 'patch', 'name' => 'Posted', 'email' => $user->email])
        ->assertRedirect(route('profile.edit'));

    expect($user->refresh()->name)->toBe('Posted');
});

test('asking for a reset link does not reveal whether an account exists', function () {
    Notification::fake();
    $user = User::factory()->create();
    $ask = fn (string $email) => $this->from(route('password.request'))
        ->post(route('password.email'), ['email' => $email])
        ->assertRedirect(route('password.request'))
        ->assertSessionHasNoErrors()
        ->getSession()->get('status');

    $known = $ask($user->email);

    expect($known)->not->toBeEmpty()
        ->and($ask('nobody@example.com'))->toBe($known)
        ->and($ask($user->email))->toBe($known);
});

test('password confirmation attempts are limited', function () {
    $user = User::factory()->create();

    foreach (range(1, 6) as $attempt) {
        $this->actingAs($user)->post(route('password.confirm.store'), ['password' => "wrong-$attempt"])->assertRedirect();
    }

    $this->post(route('password.confirm.store'), ['password' => 'password'])->assertTooManyRequests();
});

test('a rate limited form explains itself beside the field', function () {
    $user = User::factory()->create();

    foreach (range(1, 5) as $attempt) {
        $this->post(route('login.store'), ['email' => $user->email, 'password' => 'wrong']);
    }

    $this->from(route('login'))
        ->withHeader('X-Inertia', 'true')
        ->post(route('login.store'), ['email' => $user->email, 'password' => 'password'])
        ->assertRedirect(route('login'))
        ->assertSessionHasErrors('email');
    $this->assertGuest();
});

test('one address cannot try the same password on many accounts', function () {
    foreach (range(1, 30) as $attempt) {
        $this->post(route('login.store'), ['email' => "user$attempt@example.com", 'password' => 'guess']);
    }

    $this->post(route('login.store'), ['email' => 'user31@example.com', 'password' => 'guess'])->assertTooManyRequests();
});

test('changing the password logs other devices out and keeps this one', function () {
    $user = User::factory()->create();

    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password']);
    $this->get(route('profile.edit'))->assertOk();
    $this->put(route('user-password.update'), [
        'current_password' => 'password',
        'password' => 'new-password',
        'password_confirmation' => 'new-password',
    ])->assertSessionHasNoErrors();
    $this->get(route('profile.edit'))->assertOk();

    // The same change made from another device.
    $user->refresh()->forceFill(['password' => Hash::make('changed-elsewhere')])->save();
    auth()->forgetGuards();

    $this->get(route('profile.edit'))->assertRedirect(route('login'));
});

test('signed-in users who open the login page go to their own home', function (UserRole $role) {
    $this->actingAs(User::factory()->create(['role' => $role]))
        ->get(route('login'))
        ->assertRedirect($role->homePath());
})->with(UserRole::cases());

test('invited users of any role see their invitation on the teams page', function () {
    $mentor = User::factory()->create(['role' => UserRole::Mentor]);
    $team = Team::factory()->create();
    $invitation = TeamInvitation::factory()->create([
        'team_id' => $team->id,
        'email' => strtoupper($mentor->email),
        'expires_at' => now()->addDay(),
    ]);

    $this->actingAs($mentor)->get(route('teams.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('pendingInvitations', 1)
            ->where('pendingInvitations.0.code', $invitation->code));
});
