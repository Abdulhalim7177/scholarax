@php
    $help = match (trim($__env->yieldContent('code'))) {
        '401', '403' => __('Your account does not have access to this page.'),
        '404' => __('The page may have moved, or the link may be wrong.'),
        '419' => __('This page was open for too long. Go back, reload it and try again.'),
        '429' => __('That was a lot of requests. Wait a moment, then try again.'),
        '503' => __('We are making some changes. Please try again in a few minutes.'),
        default => __('Something went wrong on our side. Please try again in a moment.'),
    };
@endphp
<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>@yield('title') - {{ config('app.name') }}</title>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml">
        {{-- Styled inline, so it still works when the assets or the app do not. --}}
        <style>
            :root { color-scheme: light dark; --page: #f5f9ff; --ink: #102a43; --muted: #52606d; --link: #155eef; }
            @media (prefers-color-scheme: dark) {
                :root { --page: #0b1826; --ink: #eef4f8; --muted: #a9bacb; --link: #8db4ff; }
            }
            body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: var(--page); color: var(--ink); font: 1rem/1.6 'Plus Jakarta Sans', system-ui, sans-serif; }
            main { max-width: 28rem; padding: 2rem; }
            h1 { margin: 0; font-size: 1.75rem; line-height: 1.25; }
            p { margin: .75rem 0 1.5rem; color: var(--muted); }
            a { color: var(--link); font-weight: 700; }
            small { display: block; margin-top: 2rem; color: var(--muted); }
        </style>
    </head>
    <body>
        <main>
            <h1>@yield('message')</h1>
            <p>{{ $help }}</p>
            <a href="/" target="_top">{{ __('Go to the home page') }}</a>
            <small>{{ __('Error') }} @yield('code')</small>
        </main>
    </body>
</html>
