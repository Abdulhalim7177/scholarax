<?php

namespace App\Notifications;

use App\Enums\EmailTopic;
use App\Models\ActivityEvent;
use App\Models\MentorSession;
use App\Models\User;
use App\Support\NotificationTarget;
use Illuminate\Notifications\Messages\MailMessage;

/**
 * Emails someone about an activity that also appears in their notifications.
 */
class ActivityEmail extends TopicEmail
{
    /**
     * Create a new notification instance.
     */
    public function __construct(public ActivityEvent $event, private EmailTopic $topic)
    {
        $this->afterCommit();
    }

    /**
     * Get the topic that decides whether the person receives this email.
     */
    public function topic(): EmailTopic
    {
        return $this->topic;
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(User $notifiable): MailMessage
    {
        $message = (new MailMessage)
            ->subject($this->event->title)
            ->line($this->event->title.'.');

        if ($this->event->body !== null) {
            $message->line($this->event->body);
        }

        $session = $this->event->subject;

        if ($session instanceof MentorSession) {
            // We do not know the reader's time zone, so the zone is always stated.
            $message->line(__(':time UTC, :minutes minutes. The website shows it in your own time zone.', [
                'time' => $session->scheduled_at->utc()->format('l j F Y, H:i'),
                'minutes' => $session->duration_minutes,
            ]));
        }

        $message->action(__('View details'), url(NotificationTarget::url($this->event, $notifiable) ?? '/notifications'));

        return $this->withSettingsNote($message);
    }
}
