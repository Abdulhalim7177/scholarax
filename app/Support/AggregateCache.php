<?php

namespace App\Support;

use Closure;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

final class AggregateCache
{
    /**
     * Cache key holding the current aggregate cache version.
     */
    private const VERSION_KEY = 'aggregates:version';

    /**
     * Number of seconds a cached aggregate payload stays valid.
     */
    private const TTL = 300;

    /**
     * Resolve an aggregate payload from the cache or build and store it.
     *
     * @param  Closure(): array<string, mixed>  $callback
     * @return array<string, mixed>
     */
    public static function remember(string $key, Closure $callback): array
    {
        $cacheKey = self::key($key);

        $cached = Cache::get($cacheKey);

        if (is_array($cached)) {
            return $cached;
        }

        $payload = $callback();

        Cache::put($cacheKey, $payload, self::TTL);

        return $payload;
    }

    /**
     * Invalidate every cached aggregate payload.
     */
    public static function forget(): void
    {
        // Wait for the commit so a concurrent request cannot cache pre-commit totals.
        DB::afterCommit(static function (): void {
            Cache::add(self::VERSION_KEY, 1);
            Cache::increment(self::VERSION_KEY);
        });
    }

    /**
     * Build the versioned cache key for an aggregate payload.
     */
    private static function key(string $key): string
    {
        return 'aggregates:v'.self::version().':'.$key;
    }

    /**
     * Resolve the current aggregate cache version.
     */
    private static function version(): int
    {
        return (int) Cache::get(self::VERSION_KEY, 1);
    }
}
