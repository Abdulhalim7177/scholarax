<?php

namespace App\Actions;

use App\Enums\TeamRole;
use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Models\ApplicationDocument;
use App\Models\Team;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class DeleteUser
{
    /**
     * Delete an account together with the files and teams only it could reach.
     */
    public function handle(User $user): void
    {
        $privateFiles = ApplicationDocument::query()
            ->whereNotNull('file_path')
            ->whereIn('application_id', $user->applications()->withTrashed()->select('id'))
            ->pluck('file_path')
            ->all();
        $photos = $user->cvSopDocuments()->whereNotNull('photo_path')->pluck('photo_path')->all();
        $publicFiles = array_filter([$user->avatar, $user->mentorProfile?->intro_video_path]);

        DB::transaction(function () use ($user): void {
            $user->teams()
                ->wherePivot('role', TeamRole::Owner->value)
                ->has('memberships', '=', 1)
                ->get()
                ->each(function (Team $team): void {
                    $team->invitations()->delete();
                    $team->delete();
                });

            $user->delete();
        });

        Storage::disk('local')->delete([...$privateFiles, ...$photos]);
        Storage::disk('public')->delete($publicFiles);
    }

    /**
     * Determine whether another administrator could still sign in without this user.
     */
    public static function leavesAnAdministrator(User $user): bool
    {
        if ($user->role !== UserRole::Admin) {
            return true;
        }

        return User::query()
            ->where('role', UserRole::Admin)
            ->where('status', UserStatus::Active)
            ->when($user->exists, fn (Builder $query) => $query->whereKeyNot($user->id))
            ->exists();
    }
}
