<?php

namespace App\Notifications;

use App\Enums\EmailTopic;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * An email people can turn off in their settings.
 */
abstract class TopicEmail extends Notification implements ShouldQueue
{
    use Queueable;

    /**
     * Drop the email when the record it is about no longer exists.
     */
    public bool $deleteWhenMissingModels = true;

    /**
     * Get the topic that decides whether the person receives this email.
     */
    abstract public function topic(): EmailTopic;

    /**
     * Get the mail representation of the notification.
     */
    abstract public function toMail(User $notifiable): MailMessage;

    /**
     * Get the notification's delivery channels.
     *
     * @return array<int, string>
     */
    public function via(User $notifiable): array
    {
        return ['mail'];
    }

    /**
     * Check again at sending time, because the queue may run later.
     */
    public function shouldSend(User $notifiable, string $channel): bool
    {
        return $notifiable->receivesEmail($this->topic());
    }

    /**
     * Tell the reader how to stop these emails.
     */
    protected function withSettingsNote(MailMessage $message): MailMessage
    {
        return $message->line(__('You can choose which emails you get in your settings: :url', [
            'url' => route('email-settings.edit'),
        ]));
    }
}
