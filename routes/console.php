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
