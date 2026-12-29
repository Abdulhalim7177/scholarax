<?php

namespace App\Http\Controllers\Settings;

use App\Enums\EmailTopic;
use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\EmailSettingsRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class EmailSettingsController extends Controller
{
    /**
     * Show which emails the user receives.
     */
    public function edit(Request $request): Response
    {
        $user = $request->user();

        return Inertia::render('settings/emails', [
            'topics' => array_map(fn (EmailTopic $topic) => [
                'value' => $topic->value,
                'label' => $topic->label(),
                'description' => $topic->description($user->role),
                'enabled' => ! $user->hasMuted($topic),
            ], EmailTopic::forRole($user->role)),
        ]);
    }

    /**
     * Save which emails the user receives.
     */
    public function update(EmailSettingsRequest $request): RedirectResponse
    {
        $user = $request->user();
        $wanted = $request->validated('topics');

        // Store what is switched off, so topics added later start switched on.
        $user->forceFill([
            'muted_emails' => collect(EmailTopic::forRole($user->role))
                ->map(fn (EmailTopic $topic) => $topic->value)
                ->reject(fn (string $topic) => in_array($topic, $wanted, true))
                ->values()
                ->all(),
        ])->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Email settings saved.')]);

        return back();
    }
}
