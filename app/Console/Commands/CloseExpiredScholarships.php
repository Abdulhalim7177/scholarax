<?php

namespace App\Console\Commands;

use App\Enums\ScholarshipStatus;
use App\Models\Scholarship;
use App\Support\AggregateCache;
use Illuminate\Console\Command;

class CloseExpiredScholarships extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'platform:close-expired-scholarships';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Close live scholarships whose deadline day has passed';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $closed = Scholarship::query()
            ->live()
            ->where('deadline_at', '<', now()->startOfDay())
            ->update(['status' => ScholarshipStatus::Closed]);

        if ($closed > 0) {
            AggregateCache::forget();
        }

        $this->info("Closed {$closed} expired scholarship(s).");

        return self::SUCCESS;
    }
}
