import { Link } from '@inertiajs/react';
import { CalendarPlus, MessageCircle } from 'lucide-react';

import { greeting } from '@/lib/format';
import PageHeader from '@/components/page-header';

type MentorHeaderProps = { name: string };

export default function MentorHeader({ name }: MentorHeaderProps) {
    return (
        <PageHeader
            title={
                <>
                    {greeting()}, {name}
                </>
            }
            description="Here’s what needs your attention today. Your guidance is helping learners move closer to their goals."
        >
            <Link
                href="/mentor-messages"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-scholarly-border bg-scholarly-surface px-4 text-sm font-bold whitespace-nowrap text-scholarly-navy transition hover:border-scholarly-blue hover:text-scholarly-blue"
            >
                <MessageCircle className="size-4" /> Messages
            </Link>
            <Link
                href="/mentor-sessions"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-scholarly-blue px-4 text-sm font-bold whitespace-nowrap text-white transition hover:bg-scholarly-blue-dark"
            >
                <CalendarPlus className="size-4" /> Schedule session
            </Link>
        </PageHeader>
    );
}
