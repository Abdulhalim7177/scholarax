import { Head } from '@inertiajs/react';
import { MessageCircle } from 'lucide-react';

import ConversationView from '@/components/conversation-view';
import type { MentorMessagesProps } from '@/types/domain';
import PageHeader from '@/components/page-header';

export default function MentorMessages({
    stats,
    conversations,
    active,
    thread,
}: MentorMessagesProps) {
    return (
        <>
            <Head title="Messages" />
            <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6 lg:p-8">
                <div className="mx-auto max-w-7xl space-y-6">
                    <PageHeader
                        title="Messages"
                        description={
                            <>
                                {stats.conversations} conversations ·{' '}
                                {stats.unread} unread
                            </>
                        }
                    />

                    {conversations.length === 0 ? (
                        <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-12 text-center">
                            <MessageCircle className="mx-auto size-9 text-scholarly-blue" />
                            <p className="mt-4 font-display text-2xl">
                                No conversations yet.
                            </p>
                            <p className="mt-2 text-sm text-scholarly-slate">
                                Messages will appear here when you start
                                mentoring a learner.
                            </p>
                        </section>
                    ) : (
                        <ConversationView
                            basePath="/mentor-messages"
                            conversations={conversations.map(
                                (conversation) => ({
                                    ...conversation,
                                    name: conversation.learner,
                                }),
                            )}
                            active={
                                active && {
                                    ...active,
                                    name: active.learner,
                                    subtitle:
                                        active.goal ??
                                        'Scholarship preparation',
                                }
                            }
                            thread={thread.map((message) => ({
                                ...message,
                                mine: message.fromMentor,
                            }))}
                        />
                    )}
                </div>
            </div>
        </>
    );
}

MentorMessages.layout = () => ({
    breadcrumbs: [{ title: 'Messages', href: '/mentor-messages' }],
});
