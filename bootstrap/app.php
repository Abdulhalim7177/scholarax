<?php

use App\Http\Middleware\EnsureUserHasRole;
use App\Http\Middleware\EnsureUserIsActive;
use App\Http\Middleware\HandleAppearance;
use App\Http\Middleware\HandleInertiaRequests;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->encryptCookies(except: ['appearance', 'sidebar_state']);

        $middleware->alias([
            'role' => EnsureUserHasRole::class,
        ]);

        // A changed password signs every other device out.
        $middleware->authenticateSessions();

        $middleware->redirectUsersTo(fn (Request $request): string => $request->user()?->role->homePath() ?? '/');

        $middleware->web(append: [
            HandleAppearance::class,
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
            EnsureUserIsActive::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        // Without this, an expired form or a rate limit opens a raw error page over the app.
        $exceptions->respond(function (Response $response, Throwable $exception, Request $request): Response {
            $message = match ($response->getStatusCode()) {
                419 => __('This page expired. Please try again.'),
                429 => __('Too many attempts. Please wait a moment and try again.'),
                default => null,
            };

            if ($message === null || ! $request->hasHeader('X-Inertia')) {
                return $response;
            }

            Inertia::flash('toast', ['type' => 'error', 'message' => $message]);

            return back();
        });
    })->create();
