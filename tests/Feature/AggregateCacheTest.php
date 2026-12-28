<?php

use App\Models\Application;
use App\Models\Scholarship;
use App\Models\User;
use App\Support\AdminData;
use App\Support\AggregateCache;
use Illuminate\Support\Facades\DB;

test('dashboard aggregates are served from the cache until records change', function () {
    User::factory()->admin()->create();

    AdminData::dashboard();

    DB::flushQueryLog();
    DB::enableQueryLog();
    AdminData::dashboard();
    $queries = DB::getQueryLog();
    DB::disableQueryLog();

    expect($queries)->toBe([]);
});

test('creating a record invalidates the cached dashboard aggregates', function () {
    User::factory()->admin()->create();

    $before = AdminData::dashboard()['stats']['totalUsers'];

    User::factory()->create();

    expect(AdminData::dashboard()['stats']['totalUsers'])->toBe($before + 1);
});

test('creating an application invalidates the cached report aggregates', function () {
    User::factory()->admin()->create();

    $before = collect(AdminData::reports()['series'])->sum('applications');

    Application::factory()->create([
        'student_id' => User::factory(),
        'scholarship_id' => Scholarship::factory(),
    ]);

    $after = collect(AdminData::reports()['series'])->sum('applications');

    expect($after)->toBe($before + 1);
});

test('the aggregate cache can be versioned explicitly', function () {
    AggregateCache::remember('sample', fn (): array => ['value' => 1]);

    AggregateCache::forget();

    expect(AggregateCache::remember('sample', fn (): array => ['value' => 2]))
        ->toBe(['value' => 2]);
});
