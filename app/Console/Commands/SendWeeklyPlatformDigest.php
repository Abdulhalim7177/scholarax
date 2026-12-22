<?php

namespace App\Console\Commands;

use App\Enums\ReportStatus;
use App\Enums\ScholarshipStatus;
use App\Enums\VerificationStatus;
use App\Models\Application;
use App\Models\ContentReport;
use App\Models\MentorProfile;
use App\Models\Scholarship;
use App\Models\User;
use App\Support\ActivityLogger;
use App\Support\PlatformSettings;
use Illuminate\Console\Command;

class SendWeeklyPlatformDigest extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'platform:send-weekly-digest';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Record a weekly platform digest for administrators';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        if (! PlatformSettings::enabled('weekly_platform_digest')) {
            $this->info('Weekly platform digest is disabled.');

            return self::SUCCESS;
        }

        $since = now()->subWeek();

        $summary = sprintf(
            '%d new users, %d submitted applications, %d pending scholarships, %d mentors awaiting review, %d open reports.',
            User::query()->where('created_at', '>=', $since)->count(),
            Application::query()->where('submitted_at', '>=', $since)->count(),
            Scholarship::query()->where('status', ScholarshipStatus::Pending)->count(),
            MentorProfile::query()->where('verification_status', VerificationStatus::Pending)->count(),
            ContentReport::query()->where('status', ReportStatus::Open)->count(),
        );

        User::query()
            ->where('role', 'admin')
            ->where('status', 'active')
            ->each(function (User $admin) use ($summary): void {
                ActivityLogger::log(
                    $admin,
                    'weekly_platform_digest',
                    'Your weekly platform digest',
                    $summary,
                );
            });

        $this->info('Weekly platform digest recorded.');

        return self::SUCCESS;
    }
}
