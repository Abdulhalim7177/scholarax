<?php

namespace App\Console\Commands;

use App\Enums\ApplicationStatus;
use App\Models\Application;
use App\Models\User;
use App\Notifications\DeadlineReminder;
use App\Support\ActivityLogger;
use Illuminate\Console\Command;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\DB;

class SendDeadlineReminders extends Command
{
    /**
     * Days before a deadline when a reminder is due, nearest first.
     */
    private const STAGES = [1, 7, 14];

    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'platform:send-deadline-reminders';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Remind students about unfinished applications that are due soon';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $reminded = 0;
        User::query()
            ->active()
            ->whereNotNull('email_verified_at')
            ->whereHas('applications', fn (Builder $query) => $this->dueSoon($query))
            ->with(['applications' => fn (HasMany $query) => $this->dueSoon($query->getQuery())
                ->with(['scholarship', 'tasks'])
                ->reorder('deadline_at')])
            ->chunkById(200, function (Collection $students) use (&$reminded): void {
                foreach ($students as $student) {
                    $reminded += $this->remind($student);
                }
            });

        $this->info("Reminded {$reminded} student(s) about deadlines.");

        return self::SUCCESS;
    }

    /**
     * Limit applications to unfinished ones inside the reminder window.
     *
     * @param  Builder<Application>  $query
     * @return Builder<Application>
     */
    private function dueSoon(Builder $query): Builder
    {
        return $query
            ->whereIn('status', [ApplicationStatus::Draft, ApplicationStatus::InReview])
            ->where('deadline_at', '>=', now()->startOfDay())
            ->where('deadline_at', '<=', now()->addDays(max(self::STAGES))->endOfDay());
    }

    /**
     * Send a student one reminder covering each application that has reached a new stage.
     */
    private function remind(User $student): int
    {
        $due = $student->applications->filter(fn (Application $application) => $this->needsReminder($application))->values();

        if ($due->isEmpty()) {
            return 0;
        }

        DB::transaction(function () use ($student, $due): void {
            foreach ($due as $application) {
                $application->forceFill([
                    'reminded_deadline' => $application->deadline_at,
                    'reminded_days' => $this->stage($application),
                ])->saveQuietly();

                ActivityLogger::log(
                    $student,
                    'deadline_reminder',
                    'Application '.$application->dueLabel(),
                    $application->scholarship->title,
                    $application,
                );
            }

            $student->notify(new DeadlineReminder($due));
        });

        return 1;
    }

    /**
     * Determine whether the application has reached a stage its student was not reminded about.
     */
    private function needsReminder(Application $application): bool
    {
        // A moved deadline starts the reminders again.
        $sameDeadline = $application->reminded_deadline !== null
            && $application->deadline_at !== null
            && $application->reminded_deadline->isSameDay($application->deadline_at);

        return ! $sameDeadline || $this->stage($application) < $application->reminded_days;
    }

    /**
     * Get the current stage. Using ranges means a missed run is caught up the next day.
     */
    private function stage(Application $application): int
    {
        foreach (self::STAGES as $stage) {
            if ($application->daysLeft() <= $stage) {
                return $stage;
            }
        }

        return max(self::STAGES);
    }
}
