<?php

namespace App\Console\Commands;

use App\Enums\ApplicationStatus;
use App\Models\Application;
use App\Support\PlatformSettings;
use Illuminate\Console\Command;

class PruneApplicationData extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'platform:prune-application-data';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Soft delete closed applications beyond the configured retention window';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $months = max(1, (int) PlatformSettings::get('application_data_retention_months'));
        $cutoff = now()->subMonthsNoOverflow($months);

        $closed = [
            ApplicationStatus::OfferReceived,
            ApplicationStatus::Rejected,
            ApplicationStatus::Withdrawn,
        ];

        $deleted = Application::query()
            ->whereIn('status', $closed)
            ->where('updated_at', '<', $cutoff)
            ->delete();

        $this->info("Pruned {$deleted} application(s) older than {$months} month(s).");

        return self::SUCCESS;
    }
}
