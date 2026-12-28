import { Head, Link } from '@inertiajs/react';
import { MessageCircle } from 'lucide-react';

import ConversationView from '@/components/conversation-view';
import type { StudentMessagesProps } from '@/types/domain';
import PageHeader from '@/components/page-header';

export default function Messages({
    conversations,
    active,
    thread,
}: StudentMessagesProps) {
    return (
        <>
            <Head title="Messages" />
            <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6 lg:p-8">
                <div className="mx-auto max-w-7xl space-y-6">
                    <PageHeader
                        title="Messages"
                        description="Talk with your mentors between sessions."
                    />
                    {conversations.length === 0 ? (
                        <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-12 text-center">
                            <MessageCircle className="mx-auto size-9 text-scholarly-blue" />
                            <p className="mt-4 font-display text-2xl">
                                No conversations yet.
                            </p>
                            <p className="mt-2 text-sm text-scholarly-slate">
                                Request a mentorship to start a conversation.
                            </p>
                            <Link
                                href="/mentors"
                                className="mt-5 inline-flex h-11 items-center rounded-xl bg-scholarly-blue px-5 text-sm font-bold whitespace-nowrap text-white hover:bg-scholarly-blue-dark"
                            >
                                Find a mentor
                            </Link>
                        </section>
                    ) : (
                        <ConversationView
                            basePath="/messages"
                            conversations={conversations}
                            active={active}
                            thread={thread}
                        />
                    )}
                </div>
            </div>
        </>
    );
}

Messages.layout = () => ({
    breadcrumbs: [{ title: 'Messages', href: '/messages' }],
});
