import { Link, useForm, usePoll } from '@inertiajs/react';
import { Send } from 'lucide-react';
import type { FormEvent } from 'react';
import { useEffect, useRef } from 'react';

import InputError from '@/components/input-error';
import ReportButton from '@/components/report-button';
import { localTime, sessionDay } from '@/lib/format';
import type {
    ActiveConversation,
    ConversationMessage,
    ConversationSummary,
} from '@/types/domain';

const toneClasses = {
    blue: 'bg-scholarly-blue-soft text-scholarly-blue',
    coral: 'bg-scholarly-coral-soft text-scholarly-coral-dark',
    gold: 'bg-scholarly-gold-soft text-scholarly-gold-dark',
    teal: 'bg-scholarly-teal-soft text-scholarly-teal-dark',
};

type Props = {
    basePath: '/messages' | '/mentor-messages';
    conversations: ConversationSummary[];
    active: ActiveConversation | null;
    thread: ConversationMessage[];
};

export default function ConversationView({
    basePath,
    conversations,
    active,
    thread,
}: Props) {
    const form = useForm({ body: '' });
    const threadEnd = useRef<HTMLDivElement>(null);
    const lastMessageId = thread.at(-1)?.id;

    usePoll(15_000, {
        only: ['stats', 'conversations', 'active', 'thread', 'unreadMessages'],
    });

    useEffect(() => {
        const container = threadEnd.current?.parentElement;
        container?.scrollTo({ top: container.scrollHeight });
    }, [lastMessageId, active?.mentorshipId]);

    const send = () => {
        if (!active || form.processing || form.data.body.trim() === '') {
            return;
        }

        form.transform((data) => ({
            ...data,
            mentorship_id: active.mentorshipId,
        }));
        form.post(basePath, {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => form.reset('body'),
        });
    };

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        send();
    };

    return (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
            <nav
                aria-label="Conversations"
                className="max-h-64 space-y-1 overflow-y-auto rounded-2xl border border-scholarly-border bg-scholarly-surface p-3 lg:max-h-[640px]"
            >
                {conversations.map((conversation) => {
                    const isActive =
                        conversation.mentorshipId === active?.mentorshipId;

                    return (
                        <Link
                            key={conversation.mentorshipId}
                            href={`${basePath}?mentorship=${conversation.mentorshipId}`}
                            preserveScroll
                            aria-current={isActive ? 'true' : undefined}
                            className={`flex items-center gap-3 rounded-xl p-3 transition ${isActive ? 'bg-scholarly-blue-soft' : 'hover:bg-scholarly-blue-white'}`}
                        >
                            <span
                                className={`flex size-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${toneClasses[conversation.tone]}`}
                            >
                                {conversation.initials}
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="flex items-center justify-between gap-2">
                                    <span className="truncate text-sm font-bold">
                                        {conversation.name}
                                    </span>
                                    {conversation.unread > 0 && (
                                        <span className="w-fit shrink-0 rounded-full bg-scholarly-alert px-1.5 py-0.5 text-xs font-bold whitespace-nowrap text-white">
                                            {conversation.unread}
                                            <span className="sr-only">
                                                {' '}
                                                unread
                                            </span>
                                        </span>
                                    )}
                                </span>
                                <span className="mt-1 block truncate text-xs text-scholarly-slate">
                                    {conversation.lastMessage ??
                                        'No messages yet'}
                                </span>
                                {conversation.lastMessageAt && (
                                    <span className="mt-1 block text-xs text-scholarly-slate-light">
                                        {conversation.lastMessageAt}
                                    </span>
                                )}
                            </span>
                        </Link>
                    );
                })}
            </nav>

            <section className="flex h-[calc(100svh-19rem)] min-h-[420px] flex-col rounded-2xl border border-scholarly-border bg-scholarly-surface">
                {active ? (
                    <>
                        <div className="flex items-center gap-3 border-b border-scholarly-border p-4 sm:p-5">
                            <span
                                className={`flex size-11 shrink-0 items-center justify-center rounded-full text-xs font-bold ${toneClasses[conversations.find((item) => item.mentorshipId === active.mentorshipId)?.tone ?? 'blue']}`}
                            >
                                {active.initials}
                            </span>
                            <div className="min-w-0">
                                <h2 className="font-bold">{active.name}</h2>
                                <p className="truncate text-xs text-scholarly-slate">
                                    {active.subtitle}
                                </p>
                            </div>
                        </div>

                        <div
                            role="log"
                            aria-label={`Messages with ${active.name}`}
                            tabIndex={0}
                            className="flex-1 space-y-4 overflow-y-auto bg-scholarly-blue-white p-4 sm:p-6"
                        >
                            {thread.map((message) => (
                                <div
                                    key={message.id}
                                    className={`flex ${message.mine ? 'justify-end' : 'justify-start'}`}
                                >
                                    <div
                                        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm sm:max-w-[70%] ${message.mine ? 'rounded-br-sm bg-scholarly-blue text-white' : 'rounded-bl-sm bg-scholarly-surface text-scholarly-navy'}`}
                                    >
                                        <p className="break-words whitespace-pre-line">
                                            {message.body}
                                        </p>
                                        <div
                                            className={`mt-2 flex items-center gap-2 text-xs ${message.mine ? 'text-white' : 'text-scholarly-slate'}`}
                                        >
                                            {message.sentAt && (
                                                <time dateTime={message.sentAt}>
                                                    {sessionDay(message.sentAt)}{' '}
                                                    {localTime(message.sentAt)}
                                                </time>
                                            )}
                                            {message.mine && message.read && (
                                                <span>Read</span>
                                            )}
                                            {!message.mine && (
                                                <ReportButton
                                                    type="message"
                                                    id={message.id}
                                                    className="hover:text-scholarly-coral-dark"
                                                />
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                            {thread.length === 0 && (
                                <p className="py-16 text-center text-sm text-scholarly-slate">
                                    No messages in this conversation yet. Say
                                    hello.
                                </p>
                            )}
                            <div ref={threadEnd} />
                        </div>

                        {active.canMessage ? (
                            <form
                                onSubmit={submit}
                                className="border-t border-scholarly-border p-4 sm:p-5"
                            >
                                <div className="flex items-end gap-2">
                                    <textarea
                                        value={form.data.body}
                                        onChange={(event) =>
                                            form.setData(
                                                'body',
                                                event.target.value,
                                            )
                                        }
                                        onKeyDown={(event) => {
                                            if (
                                                event.key === 'Enter' &&
                                                (event.ctrlKey || event.metaKey)
                                            ) {
                                                event.preventDefault();
                                                send();
                                            }
                                        }}
                                        rows={2}
                                        maxLength={5000}
                                        aria-label={`Message ${active.name}`}
                                        placeholder={`Message ${active.name}…`}
                                        className="min-h-11 flex-1 rounded-xl border border-scholarly-border bg-scholarly-blue-white p-3 text-sm outline-none focus:border-scholarly-blue"
                                    />
                                    <button
                                        type="submit"
                                        disabled={
                                            form.processing ||
                                            form.data.body.trim() === ''
                                        }
                                        className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-scholarly-blue text-white hover:bg-scholarly-blue-dark disabled:opacity-50"
                                        aria-label="Send message"
                                    >
                                        <Send className="size-4" />
                                    </button>
                                </div>
                                <InputError
                                    message={form.errors.body}
                                    className="mt-1"
                                />
                            </form>
                        ) : (
                            <p className="border-t border-scholarly-border p-5 text-center text-sm text-scholarly-slate">
                                This mentorship has ended, so new messages are
                                turned off.
                            </p>
                        )}
                    </>
                ) : (
                    <p className="flex flex-1 items-center justify-center p-10 text-center text-sm text-scholarly-slate">
                        Select a conversation to start messaging.
                    </p>
                )}
            </section>
        </div>
    );
}
