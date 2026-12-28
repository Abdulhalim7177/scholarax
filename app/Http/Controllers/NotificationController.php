<?php

namespace App\Http\Controllers;

use App\Models\ActivityEvent;
use App\Support\NotificationTarget;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class NotificationController extends Controller
{
    /**
     * Display the signed-in user's activity notifications.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();

        $notifications = $user
            ->activityEvents()
            ->with('subject')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (ActivityEvent $event) => [
                'id' => $event->id,
                'type' => $event->type,
                'title' => $event->title,
                'body' => $event->body,
                'isRead' => $event->read_at !== null,
                'hasTarget' => NotificationTarget::url($event, $user) !== null,
                'createdAt' => $event->created_at?->toIso8601String(),
            ]);

        return Inertia::render('notifications', [
            'notifications' => $notifications,
        ]);
    }

    /**
     * Mark a notification as read and open what it is about.
     */
    public function open(Request $request, ActivityEvent $event): RedirectResponse
    {
        abort_unless($event->user_id === $request->user()->id, 404);

        if ($event->read_at === null) {
            $event->update(['read_at' => now()]);
        }

        return redirect(NotificationTarget::url($event, $request->user()) ?? route('notifications'));
    }

    /**
     * Mark every notification as read.
     */
    public function readAll(Request $request): RedirectResponse
    {
        $request->user()
            ->activityEvents()
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        return back();
    }
}
