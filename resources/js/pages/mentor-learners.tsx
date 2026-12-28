import { Head, Link } from '@inertiajs/react';
import { MessageCircle, Search, TrendingUp, UsersRound } from 'lucide-react';
import { useMemo, useState } from 'react';

import type { MentorLearnersProps } from '@/types/domain';
import PageHeader from '@/components/page-header';
import StatStrip, { Stat } from '@/components/stat-strip';

const toneClasses = {
    blue: 'bg-scholarly-blue-soft text-scholarly-blue',
    coral: 'bg-scholarly-coral-soft text-scholarly-coral-dark',
    gold: 'bg-scholarly-gold-soft text-scholarly-gold-dark',
    teal: 'bg-scholarly-teal-soft text-scholarly-teal-dark',
};

const statusClasses = {
    active: 'text-scholarly-slate',
    new: 'text-scholarly-teal-dark',
    warn: 'text-scholarly-coral-dark',
    muted: 'text-scholarly-slate-light',
};

export default function MentorLearners({
    stats,
    learners,
}: MentorLearnersProps) {
    const [query, setQuery] = useState('');
    const filtered = useMemo(
        () =>
            learners.filter((learner) =>
                `${learner.name} ${learner.goal}`
                    .toLowerCase()
                    .includes(query.toLowerCase()),
            ),
        [learners, query],
    );

    return (
        <>
            <Head title="My learners" />
            <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6 lg:p-8">
                <div className="mx-auto max-w-7xl space-y-6">
                    <PageHeader
                        title="My learners"
                        description="See where each learner is in their journey and offer the right nudge at the right time."
                    >
                        <label className="relative block w-full md:w-72">
                            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-scholarly-slate-light" />
                            <input
                                aria-label="Search your learners"
                                value={query}
                                onChange={(event) =>
                                    setQuery(event.target.value)
                                }
                                placeholder="Search your learners"
                                className="h-11 w-full rounded-xl border border-scholarly-border bg-scholarly-surface pr-3 pl-9 text-sm outline-none focus:border-scholarly-blue"
                            />
                        </label>
                    </PageHeader>
                    <StatStrip>
                        <Stat
                            icon={UsersRound}
                            label="Active learners"
                            value={stats.activeLearners}
                        />
                        <Stat
                            icon={TrendingUp}
                            label="Average progress"
                            value={<>{stats.averageProgress}%</>}
                        />
                        <Stat
                            icon={MessageCircle}
                            label="Unread messages"
                            value={stats.unreadMessages}
                        />
                    </StatStrip>
                    <section className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                        {filtered.map((learner) => (
                            <article
                                key={learner.id}
                                className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-5"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <div
                                            className={`flex size-11 items-center justify-center rounded-xl text-xs font-bold ${toneClasses[learner.tone]}`}
                                        >
                                            {learner.initials}
                                        </div>
                                        <div>
                                            <h2 className="font-bold">
                                                {learner.name}
                                            </h2>
                                            <p
                                                className={`mt-1 text-xs ${statusClasses[learner.statusTone]}`}
                                            >
                                                {learner.status}
                                            </p>
                                        </div>
                                    </div>
                                    <Link
                                        href={learner.messageUrl}
                                        aria-label={`Message ${learner.name}`}
                                        className="rounded-lg p-2 text-scholarly-slate hover:bg-scholarly-blue-soft hover:text-scholarly-blue"
                                    >
                                        <MessageCircle className="size-4" />
                                    </Link>
                                </div>
                                <p className="mt-5 text-sm font-semibold text-scholarly-navy">
                                    {learner.goal}
                                </p>
                                <div className="mt-4 flex items-center justify-between text-xs">
                                    <span className="text-scholarly-slate">
                                        Journey progress
                                    </span>
                                    <strong>{learner.progress}%</strong>
                                </div>
                                <div className="mt-2 h-2 rounded-full bg-scholarly-blue-white">
                                    <div
                                        className="h-full rounded-full bg-scholarly-blue"
                                        style={{
                                            width: `${learner.progress}%`,
                                        }}
                                    />
                                </div>
                                <p className="mt-4 text-xs text-scholarly-slate">
                                    Next:{' '}
                                    <strong className="text-scholarly-navy">
                                        {learner.next}
                                    </strong>
                                </p>
                                <Link
                                    href={`/mentor-learners/${learner.id}`}
                                    className="mt-5 inline-flex items-center gap-2 text-xs font-bold text-scholarly-blue"
                                >
                                    View learner profile
                                </Link>
                            </article>
                        ))}
                    </section>
                    {filtered.length === 0 && (
                        <p className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-10 text-center text-sm text-scholarly-slate">
                            No learners match “{query}”.
                        </p>
                    )}
                </div>
            </div>
        </>
    );
}

MentorLearners.layout = () => ({
    breadcrumbs: [{ title: 'My learners', href: '/mentor-learners' }],
});
