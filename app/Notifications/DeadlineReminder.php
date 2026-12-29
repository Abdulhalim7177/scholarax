<?php

namespace App\Notifications;

use App\Enums\EmailTopic;
use App\Models\Application;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Notifications\Messages\MailMessage;

/**
 * Reminds a student about every application that is due soon, in one email.
 */
class DeadlineReminder extends TopicEmail
{
    /**
     * Create a new notification instance.
     *
     * @param  Collection<int, Application>  $applications
     */
    public function __construct(public Collection $applications)
    {
        $this->afterCommit();
    }

    /**
     * Get the topic that decides whether the person receives this email.
     */
    public function topic(): EmailTopic
    {
        return EmailTopic::Deadlines;
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(User $notifiable): MailMessage
    {
        $first = $this->applications->first();
        $single = $first instanceof Application && $this->applications->count() === 1;

        $message = (new MailMessage)->subject($single
            ? $first->scholarship->title.': '.$first->dueLabel()
            : __(':count application deadlines are coming up', ['count' => $this->applications->count()]));

        foreach ($this->applications as $application) {
            $openTasks = $application->tasks->whereNull('completed_at')->count();

            $message->line(trim(__(':title is :due (:date). :tasks', [
                'title' => $application->scholarship->title,
                'due' => $application->dueLabel(),
                'date' => $application->deadline_at?->format('j F Y'),
                'tasks' => match (true) {
                    $application->tasks->isEmpty() => '',
                    $openTasks === 0 => __('All your tasks are done, so you are ready to submit.'),
                    default => trans_choice('{1} You have 1 task left.|[2,*] You have :count tasks left.', $openTasks),
                },
            ])));
        }

        $message
            ->line(__('Check the exact closing time on the official scholarship page.'))
            ->action(
                $single ? __('Open application') : __('Open my applications'),
                $single ? url('/applications/'.$first->id) : url('/applications'),
            );

        return $this->withSettingsNote($message);
    }
}
