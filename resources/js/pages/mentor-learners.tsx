import { Head, Link, router, useForm } from '@inertiajs/react';
import { MessageCircle, Search, TrendingUp, UsersRound } from 'lucide-react';
import type { FormEvent } from 'react';
import { useMemo, useState } from 'react';

import InputError from '@/components/input-error';
import type {
    MentorLearnersProps,
    MentorshipRequestItem,
} from '@/types/domain';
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

function RequestCard({ request }: { request: MentorshipRequestItem }) {
    const [declining, setDeclining] = useState(false);
    const [accepting, setAccepting] = useState(false);
    const form = useForm({ reason: '' });

    const accept = () =>
        router.post(
            `/mentor-requests/${request.id}/accept`,
            {},
            {
                preserveScroll: true,
                onStart: () => setAccepting(true),
                onFinish: () => setAccepting(false),
            },
        );

    const decline = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        form.post(`/mentor-requests/${request.id}/decline`, {
            preserveScroll: true,
        });
    };

    return (
        <li className="p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                    {request.avatarUrl ? (
                        <img
                            src={request.avatarUrl}
                            alt=""
                            className="size-11 shrink-0 rounded-xl object-cover"
                        />
                    ) : (
                        <span
                            className={`flex size-11 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${toneClasses[request.tone]}`}
                        >
                            {request.initials}
                        </span>
                    )}
                    <div className="min-w-0">
                        <h3 className="font-bold">{request.name}</h3>
                        {request.requested && (
                            <p className="mt-0.5 text-xs text-scholarly-slate">
                                Asked {request.requested}
                            </p>
                        )}
                        <p className="mt-2 max-w-prose text-sm leading-6 break-words whitespace-pre-line">
                            {request.goal ??
                                'They did not say what they are working towards.'}
                        </p>
                    </div>
                </div>
                {!declining && (
                    <div className="flex shrink-0 gap-2">
                        <button
                            type="button"
                            onClick={accept}
                            disabled={accepting}
                            aria-label={`Accept ${request.name}`}
                            className="h-10 rounded-xl bg-scholarly-blue px-5 text-sm font-bold text-white hover:bg-scholarly-blue-dark disabled:opacity-60"
                        >
                            Accept
                        </button>
                        <button
                            type="button"
                            onClick={() => setDeclining(true)}
                            disabled={accepting}
                            aria-label={`Decline ${request.name}`}
                            className="h-10 rounded-xl border border-scholarly-border px-5 text-sm font-bold hover:border-scholarly-coral hover:text-scholarly-coral-dark"
                        >
                            Decline
                        </button>
                    </div>
                )}
            </div>
            {declining && (
                <form
                    onSubmit={decline}
                    className="mt-4 rounded-xl bg-scholarly-blue-white p-4"
                >
                    <label
                        htmlFor={`reason-${request.id}`}
                        className="text-xs font-bold"
                    >
                        Reason (optional, {request.name} will see this)
                    </label>
                    <textarea
                        id={`reason-${request.id}`}
                        value={form.data.reason}
                        onChange={(event) =>
                            form.setData('reason', event.target.value)
                        }
                        rows={2}
                        maxLength={500}
                        className="mt-1 w-full rounded-lg border border-scholarly-border bg-scholarly-surface p-3 text-sm outline-none focus:border-scholarly-blue"
                    />
                    <InputError message={form.errors.reason} className="mt-1" />
                    <div className="mt-3 flex gap-2">
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="h-10 rounded-xl bg-scholarly-navy px-5 text-sm font-bold text-white disabled:opacity-60"
                        >
                            Decline request
                        </button>
                        <button
                            type="button"
                            onClick={() => setDeclining(false)}
                            className="h-10 rounded-xl px-3 text-sm font-bold text-scholarly-slate"
                        >
                            Go back
                        </button>
                    </div>
                </form>
            )}
        </li>
    );
}

export default function MentorLearners({
    stats,
    requests,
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
                    {requests.length > 0 && (
                        <section
                            aria-labelledby="requests-heading"
                            className="rounded-2xl border border-scholarly-border bg-scholarly-surface"
                        >
                            <div className="border-b border-scholarly-border px-5 py-4">
                                <h2
                                    id="requests-heading"
                                    className="text-lg font-bold"
                                >
                                    Requests ({requests.length})
                                </h2>
                                <p className="mt-1 text-sm text-scholarly-slate">
                                    Accepting lets you message the student and
                                    follow their applications.
                                </p>
                            </div>
                            <ul className="divide-y divide-scholarly-border">
                                {requests.map((request) => (
                                    <RequestCard
                                        key={request.id}
                                        request={request}
                                    />
                                ))}
                            </ul>
                        </section>
                    )}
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
                            {learners.length === 0
                                ? 'No learners yet. Students you accept will appear here.'
                                : `No learners match “${query}”.`}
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
