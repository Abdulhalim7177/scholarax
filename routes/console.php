<?php

use App\Models\TeamInvitation;
use Illuminate\Support\Facades\Schedule;

Schedule::call(function () {
    TeamInvitation::query()
        ->whereNotNull('expires_at')
        ->where('expires_at', '<', now())
        ->delete();
})->daily()->description('Delete expired team invitations');

Schedule::command('platform:prune-application-data')
    ->daily()
    ->description('Prune application data beyond the retention window');

Schedule::command('platform:send-weekly-digest')
    ->weeklyOn(1, '08:00')
    ->description('Record the weekly platform digest for administrators');

Schedule::command('platform:close-expired-scholarships')
    ->dailyAt('00:05')
    ->description('Close scholarships whose deadline has passed');

Schedule::command('platform:check-scholarship-links')
    ->dailyAt('03:00')
    ->withoutOverlapping()
    ->runInBackground()
    ->description('Find official scholarship links that stopped working');

Schedule::command('platform:send-deadline-reminders')
    ->dailyAt('07:00')
    ->withoutOverlapping()
    ->description('Remind students about applications that are due soon');

// Lets one cron entry deliver queued email on hosts without a separate queue worker.
Schedule::command('queue:work --stop-when-empty --tries=3 --max-time=50')
    ->everyMinute()
    ->withoutOverlapping(5)
    ->runInBackground()
    ->description('Send queued emails and build queued reports');
