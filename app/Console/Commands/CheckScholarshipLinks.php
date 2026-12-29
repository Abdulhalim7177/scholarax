<?php

namespace App\Console\Commands;

use App\Enums\LinkResult;
use App\Models\Scholarship;
use App\Support\AggregateCache;
use App\Support\LinkChecker;
use Illuminate\Console\Command;
use Illuminate\Database\Eloquent\Builder;
use Throwable;

class CheckScholarshipLinks extends Command
{
    /**
     * Failures in a row before a silent site counts as a problem.
     */
    private const FAILURES_BEFORE_PROBLEM = 2;

    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'platform:check-scholarship-links {--limit=100 : Most links to open in one run}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Open the official links of live scholarships and flag the ones that stopped working';

    /**
     * Execute the console command.
     */
    public function handle(LinkChecker $checker): int
    {
        // Each link is opened weekly, and daily while something is wrong with it.
        $scholarships = Scholarship::query()
            ->live()
            ->whereNotNull('application_url')
            ->where(fn (Builder $query) => $query
                ->whereNull('link_checked_at')
                ->orWhere('link_checked_at', '<=', now()->subDays(7)->addHour())
                ->orWhere(fn (Builder $query) => $query
                    ->where('link_failures', '>', 0)
                    ->where('link_checked_at', '<=', now()->subDay()->addHour())))
            ->orderByRaw('link_checked_at is not null')
            ->orderBy('link_checked_at')
            ->limit((int) $this->option('limit'))
            ->get();

        $results = $scholarships->mapWithKeys(fn (Scholarship $scholarship) => [
            $scholarship->id => $this->open($checker, $scholarship),
        ]);

        // When nothing at all answers, our own connection is the likelier cause.
        if ($results->count() >= 3 && $results->every(fn (LinkResult $result) => $result === LinkResult::Unreachable)) {
            $this->error('No site could be reached, so nothing was changed. Check this server’s connection.');

            return self::FAILURE;
        }

        foreach ($scholarships as $scholarship) {
            $this->record($scholarship, $results[$scholarship->id]);
        }

        AggregateCache::forget();
        $this->info("Checked {$results->count()} link(s).");

        return self::SUCCESS;
    }

    /**
     * Open one link, so that a problem with it cannot stop the others.
     */
    private function open(LinkChecker $checker, Scholarship $scholarship): LinkResult
    {
        try {
            return $checker->check((string) $scholarship->application_url);
        } catch (Throwable $exception) {
            report($exception);

            return LinkResult::Unreachable;
        }
    }

    /**
     * Save the result without marking the listing as edited.
     */
    private function record(Scholarship $scholarship, LinkResult $result): void
    {
        $failed = in_array($result, [LinkResult::Missing, LinkResult::Unreachable, LinkResult::Refused], true);
        $failures = $failed ? min($scholarship->link_failures + 1, 255) : 0;

        Scholarship::query()
            ->whereKey($scholarship->id)
            // Skip the result if an admin changed the link in the meantime.
            ->where('application_url', $scholarship->application_url)
            ->toBase()
            ->update([
                'link_checked_at' => now(),
                'link_failures' => $failures,
                'link_problem' => match ($result) {
                    LinkResult::Missing => 'The official page was not found.',
                    LinkResult::Refused => 'The official link is not a public web page.',
                    LinkResult::Unreachable => $failures >= self::FAILURES_BEFORE_PROBLEM
                        ? 'The official site is not responding.'
                        : null,
                    LinkResult::Working, LinkResult::Unknown => null,
                },
            ]);
    }
}
