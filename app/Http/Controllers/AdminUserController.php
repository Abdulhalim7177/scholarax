<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Http\Requests\Admin\UpdateUserRoleRequest;
use App\Http\Requests\Admin\UpdateUserStatusRequest;
use App\Models\AdminAuditLog;
use App\Models\Application;
use App\Models\MentorProfile;
use App\Models\User;
use App\Support\ActivityLogger;
use App\Support\AdminAudit;
use App\Support\AdminData;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class AdminUserController extends Controller
{
    /**
     * Display the platform user directory.
     */
    public function index(Request $request): Response
    {
        $filters = [
            'q' => trim((string) $request->input('q', '')),
            'role' => (string) $request->input('role', ''),
            'status' => (string) $request->input('status', ''),
        ];

        $query = User::query()->with('mentorProfile:id,user_id,verification_status');

        $role = UserRole::tryFrom($filters['role']);

        if ($role !== null) {
            $query->where('role', $role);
        }

        $status = UserStatus::tryFrom($filters['status']);

        if ($status === UserStatus::Suspended) {
            $query->where('status', UserStatus::Suspended);
        } elseif ($status === UserStatus::Active) {
            $query->where('status', UserStatus::Active);
        }

        if ($filters['q'] !== '') {
            $like = '%'.$filters['q'].'%';

            $query->where(function (Builder $query) use ($like): void {
                $query->where('name', 'like', $like)->orWhere('email', 'like', $like);
            });
        }

        $users = $query
            ->latest()
            ->paginate(10)
            ->withQueryString()
            ->through(fn (User $user) => $this->row($user));

        return Inertia::render('admin-users', [
            'users' => $users,
            'filters' => $filters,
            'roles' => [
                ['value' => '', 'label' => 'All users'],
                ['value' => UserRole::Student->value, 'label' => 'Students'],
                ['value' => UserRole::Mentor->value, 'label' => 'Mentors'],
                ['value' => UserRole::Admin->value, 'label' => 'Admins'],
            ],
            'statuses' => [
                ['value' => '', 'label' => 'Any status'],
                ['value' => UserStatus::Active->value, 'label' => 'Active'],
                ['value' => UserStatus::Suspended->value, 'label' => 'Suspended'],
            ],
            'stats' => [
                'total' => User::query()->count(),
                'verifiedMentors' => MentorProfile::query()->verified()->count(),
                'newThisWeek' => User::query()->where('created_at', '>=', now()->subWeek())->count(),
                'suspended' => User::query()->where('status', UserStatus::Suspended)->count(),
            ],
        ]);
    }

    /**
     * Display a single user with their platform footprint.
     */
    public function show(User $user): Response
    {
        Gate::authorize('view', $user);

        $user->load([
            'studentProfile',
            'mentorProfile.country',
            'applications' => fn ($query) => $query->with('scholarship:id,title,slug')->latest('updated_at'),
            'mentorships' => fn ($query) => $query->with('mentorProfile.user:id,name')->latest('started_at'),
        ]);

        $activity = $user->activityEvents()->take(12)->get();
        $audit = AdminAuditLog::query()
            ->with('admin:id,name')
            ->where('subject_type', $user->getMorphClass())
            ->where('subject_id', $user->id)
            ->latest()
            ->take(10)
            ->get();

        return Inertia::render('admin-user-detail', [
            'user' => [
                ...$this->row($user),
                'emailVerifiedAt' => $user->email_verified_at?->toIso8601String(),
                'suspendedAt' => $user->suspended_at?->toIso8601String(),
                'suspensionReason' => $user->suspension_reason,
                'accountStatus' => $user->status->value,
                'accountStatusLabel' => $user->status->label(),
                'twoFactorEnabled' => $user->two_factor_confirmed_at !== null,
                'studentProfile' => $user->studentProfile === null ? null : [
                    'headline' => $user->studentProfile->headline,
                    'city' => $user->studentProfile->city,
                    'bio' => $user->studentProfile->bio,
                ],
                'mentorProfile' => $user->mentorProfile === null ? null : [
                    'id' => $user->mentorProfile->id,
                    'headline' => $user->mentorProfile->headline,
                    'organization' => $user->mentorProfile->organization,
                    'country' => $user->mentorProfile->country?->name,
                    'verificationStatus' => $user->mentorProfile->verification_status->value,
                    'verificationLabel' => $user->mentorProfile->verification_status->label(),
                    'isFeatured' => $user->mentorProfile->is_featured,
                    'rating' => number_format((float) $user->mentorProfile->rating_avg, 1),
                    'learners' => $user->mentorProfile->learners_count,
                ],
                'stats' => [
                    'applications' => $user->applications->count(),
                    'mentorships' => $user->mentorships->count(),
                    'savedScholarships' => $user->savedScholarships()->count(),
                    'activity' => $user->activityEvents()->count(),
                ],
            ],
            'applications' => $user->applications->take(8)->map(fn (Application $application) => [
                'id' => $application->id,
                'scholarship' => $application->scholarship->title,
                'status' => $application->status->value,
                'statusLabel' => $application->status->label(),
                'progress' => $application->progress,
                'updatedAt' => $application->updated_at?->toIso8601String(),
            ])->values(),
            'mentorships' => $user->mentorships->take(8)->map(fn ($mentorship) => [
                'id' => $mentorship->id,
                'mentor' => $mentorship->mentorProfile->user->name,
                'status' => $mentorship->status->value,
                'statusLabel' => $mentorship->status->label(),
                'startedAt' => $mentorship->started_at?->toIso8601String(),
            ])->values(),
            'activity' => $activity->map(fn ($event) => [
                'id' => $event->id,
                'type' => $event->type,
                'title' => $event->title,
                'body' => $event->body,
                'createdAt' => $event->created_at?->toIso8601String(),
            ])->values(),
            'audit' => $audit->map(fn (AdminAuditLog $log) => $this->auditRow($log))->values(),
            'roles' => collect(UserRole::cases())
                ->map(fn (UserRole $role) => ['value' => $role->value, 'label' => $role->label()])
                ->values()
                ->all(),
            'isSelf' => request()->user()?->is($user) ?? false,
        ]);
    }

    /**
     * Change the role assigned to a user.
     */
    public function updateRole(UpdateUserRoleRequest $request, User $user): RedirectResponse
    {
        Gate::authorize('updateRole', $user);

        $admin = $request->user();
        $role = UserRole::from((string) $request->validated('role'));

        abort_if($admin->is($user), 403, __('You cannot change your own role.'));

        if ($user->role === UserRole::Admin && $role !== UserRole::Admin) {
            $this->ensureAnotherAdminExists($user);
        }

        DB::transaction(function () use ($user, $role): void {
            $user->forceFill(['role' => $role])->save();

            if ($role === UserRole::Mentor && $user->mentorProfile === null) {
                MentorProfile::query()->create([
                    'user_id' => $user->id,
                    'verification_status' => 'pending',
                ]);
            }
        });

        ActivityLogger::log(
            $user,
            'account_role_updated',
            'Your account role was updated',
            $role->label(),
            $user,
        );

        AdminAudit::record(
            $admin,
            'user.role_updated',
            __('Changed the role for :name to :role.', ['name' => $user->name, 'role' => $role->label()]),
            $user,
            ['role' => $role->value],
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => __('User role updated.')]);

        return back();
    }

    /**
     * Suspend or reactivate a user account.
     */
    public function updateStatus(UpdateUserStatusRequest $request, User $user): RedirectResponse
    {
        Gate::authorize('suspend', $user);

        $admin = $request->user();
        $status = UserStatus::from((string) $request->validated('status'));

        abort_if($admin->is($user), 403, __('You cannot change your own account status.'));

        if ($status === UserStatus::Suspended && $user->role === UserRole::Admin) {
            $this->ensureAnotherAdminExists($user);
        }

        $user->forceFill([
            'status' => $status,
            'suspended_at' => $status === UserStatus::Suspended ? CarbonImmutable::now() : null,
            'suspension_reason' => $status === UserStatus::Suspended
                ? $request->validated('suspension_reason')
                : null,
        ])->save();

        ActivityLogger::log(
            $user,
            'account_status_updated',
            $status === UserStatus::Suspended
                ? 'Your account was suspended'
                : 'Your account was reactivated',
            $status === UserStatus::Suspended ? $request->validated('suspension_reason') : null,
            $user,
        );

        AdminAudit::record(
            $admin,
            $status === UserStatus::Suspended ? 'user.suspended' : 'user.reactivated',
            $status === UserStatus::Suspended
                ? __('Suspended :name.', ['name' => $user->name])
                : __('Reactivated :name.', ['name' => $user->name]),
            $user,
            ['reason' => $request->validated('suspension_reason')],
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $status === UserStatus::Suspended
                ? __('User suspended.')
                : __('User reactivated.'),
        ]);

        return back();
    }

    /**
     * Mark a user's email address as verified.
     */
    public function verifyEmail(Request $request, User $user): RedirectResponse
    {
        Gate::authorize('verifyEmail', $user);

        if ($user->email_verified_at === null) {
            $user->forceFill(['email_verified_at' => CarbonImmutable::now()])->save();

            AdminAudit::record(
                $request->user(),
                'user.email_verified',
                __('Verified the email address for :name.', ['name' => $user->name]),
                $user,
            );
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Email marked as verified.')]);

        return back();
    }

    /**
     * Permanently remove a user account.
     */
    public function destroy(Request $request, User $user): RedirectResponse
    {
        Gate::authorize('delete', $user);

        $admin = $request->user();

        abort_if($admin->is($user), 403, __('You cannot delete your own account.'));

        if ($user->role === UserRole::Admin) {
            $this->ensureAnotherAdminExists($user);
        }

        AdminAudit::record(
            $admin,
            'user.deleted',
            __('Deleted the account for :name.', ['name' => $user->name]),
            $user,
            ['email' => $user->email, 'role' => $user->role->value],
        );

        $user->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('User deleted.')]);

        return to_route('admin-users.index');
    }

    /**
     * Build the shared user row payload.
     *
     * @return array<string, mixed>
     */
    private function row(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role->value,
            'roleLabel' => $user->role->label(),
            'status' => $user->status->value === UserStatus::Suspended->value
                ? 'suspended'
                : ($user->email_verified_at === null ? 'pending' : 'active'),
            'statusLabel' => $user->status->value === UserStatus::Suspended->value
                ? 'Suspended'
                : ($user->email_verified_at === null ? 'Pending' : 'Active'),
            'initials' => AdminData::initials($user->name),
            'tone' => AdminData::accent($user->id),
            'mentorProfileId' => $user->mentorProfile?->id,
            'joinedAt' => $user->created_at?->toIso8601String(),
        ];
    }

    /**
     * Ensure the platform keeps at least one administrator.
     */
    private function ensureAnotherAdminExists(User $user): void
    {
        $remaining = User::query()
            ->where('role', UserRole::Admin)
            ->whereKeyNot($user->id)
            ->count();

        abort_if($remaining === 0, 403, __('The platform must keep at least one administrator.'));
    }

    /**
     * Build a single audit row.
     *
     * @return array<string, mixed>
     */
    private function auditRow(AdminAuditLog $log): array
    {
        return [
            'id' => $log->id,
            'action' => $log->action,
            'description' => $log->description,
            'admin' => optional($log->admin)->name ?? 'System',
            'createdAt' => $log->created_at?->toIso8601String(),
        ];
    }
}
