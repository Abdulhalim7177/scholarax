<?php

namespace App\Providers;

use App\Models\ActivityEvent;
use App\Models\Application;
use App\Models\ApplicationDocument;
use App\Models\ApplicationTask;
use App\Models\ContentReport;
use App\Models\DocumentReview;
use App\Models\MentorProfile;
use App\Models\MentorReview;
use App\Models\MentorSession;
use App\Models\Mentorship;
use App\Models\ReportExport;
use App\Models\Scholarship;
use App\Models\User;
use App\Support\AggregateCache;
use Carbon\CarbonImmutable;
use Illuminate\Mail\Markdown;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();
        $this->registerAggregateInvalidation();
    }

    /**
     * Invalidate cached dashboard and report aggregates when records change.
     */
    protected function registerAggregateInvalidation(): void
    {
        $models = [
            ActivityEvent::class,
            Application::class,
            ApplicationDocument::class,
            ApplicationTask::class,
            ContentReport::class,
            DocumentReview::class,
            MentorProfile::class,
            MentorReview::class,
            MentorSession::class,
            Mentorship::class,
            ReportExport::class,
            Scholarship::class,
            User::class,
        ];

        foreach ($models as $model) {
            $model::saved(static fn () => AggregateCache::forget());
            $model::deleted(static fn () => AggregateCache::forget());
        }
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        // Names and titles people type must not become links in our emails.
        Markdown::withSecuredEncoding();

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
