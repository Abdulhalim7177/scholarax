import { Head, Link, router, useForm } from '@inertiajs/react';
import { MessageCircle, Star, UsersRound, Video } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';

import { confirmAction } from '@/components/confirm-dialog';
import InputError from '@/components/input-error';
import { localTime, sessionDay } from '@/lib/format';
import type {
    MyMentorsProps,
    StudentMentorshipItem,
    StudentSessionItem,
} from '@/types/domain';
import PageHeader from '@/components/page-header';

const toneClasses = {
    blue: 'bg-scholarly-blue-soft text-scholarly-blue',
    coral: 'bg-scholarly-coral-soft text-scholarly-coral-dark',
    gold: 'bg-scholarly-gold-soft text-scholarly-gold-dark',
    teal: 'bg-scholarly-teal-soft text-scholarly-teal-dark',
};

function RatingForm({ mentorship }: { mentorship: StudentMentorshipItem }) {
    const [open, setOpen] = useState(false);
    const form = useForm({
        rating: mentorship.review?.rating ?? 0,
        comment: mentorship.review?.comment ?? '',
    });

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        form.post(`/mentorships/${mentorship.id}/review`, {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => setOpen(false),
        });
    };

    if (!open) {
        return (
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-scholarly-blue hover:text-scholarly-blue-dark"
            >
                <Star className="size-3.5" />
                {mentorship.review
                    ? `You rated ${mentorship.review.rating} out of 5 · Edit`
                    : 'Rate your mentor'}
            </button>
        );
    }

    return (
        <form
            onSubmit={submit}
            className="space-y-3 rounded-xl bg-scholarly-blue-white p-4"
        >
            <fieldset>
                <legend className="text-xs font-bold">Your rating</legend>
                <div className="mt-2 flex gap-1">
                    {[1, 2, 3, 4, 5].map((value) => (
                        <label
                            key={value}
                            className="cursor-pointer rounded has-focus-visible:ring-2 has-focus-visible:ring-scholarly-blue"
                        >
                            <input
                                type="radio"
                                name={`rating-${mentorship.id}`}
                                value={value}
                                checked={form.data.rating === value}
                                onChange={() => form.setData('rating', value)}
                                className="sr-only"
                            />
                            <span className="sr-only">{value} out of 5</span>
                            <Star
                                aria-hidden
                                className={`size-6 text-scholarly-gold ${value <= form.data.rating ? 'fill-scholarly-gold' : ''}`}
                            />
                        </label>
                    ))}
                </div>
                <InputError message={form.errors.rating} className="mt-1" />
            </fieldset>
            <div>
                <label
                    htmlFor={`comment-${mentorship.id}`}
                    className="text-xs font-bold"
                >
                    Comment (optional, shown on their profile)
                </label>
                <textarea
                    id={`comment-${mentorship.id}`}
                    value={form.data.comment}
                    onChange={(event) =>
                        form.setData('comment', event.target.value)
                    }
                    rows={3}
                    maxLength={2000}
                    className="mt-1 w-full rounded-lg border border-scholarly-border bg-scholarly-surface p-3 text-sm outline-none focus:border-scholarly-blue"
                />
                <InputError message={form.errors.comment} className="mt-1" />
            </div>
            <div className="flex gap-2">
                <button
                    type="submit"
                    disabled={form.processing || form.data.rating === 0}
                    className="h-9 rounded-lg bg-scholarly-blue px-4 text-xs font-bold text-white hover:bg-scholarly-blue-dark disabled:opacity-50"
                >
                    Save rating
                </button>
                <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="h-9 rounded-lg px-3 text-xs font-bold text-scholarly-slate"
                >
                    Close
                </button>
            </div>
        </form>
    );
}

function SessionItem({ session }: { session: StudentSessionItem }) {
    const cancel = async () => {
        if (
            !(await confirmAction({
                title: `Cancel “${session.topic}”?`,
                description: 'Your mentor will be told.',
                confirmLabel: 'Cancel session',
            }))
        ) {
            return;
        }

        router.patch(
            `/mentorship-sessions/${session.id}/cancel`,
            {},
            { preserveScroll: true },
        );
    };

    return (
        <li className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-scholarly-blue-white p-3">
            <div className="min-w-0">
                <p className="text-sm font-bold">{session.topic}</p>
                <p className="mt-1 text-xs text-scholarly-slate">
                    {sessionDay(session.scheduledAt)} ·{' '}
                    {localTime(session.scheduledAt)} · {session.duration} min ·{' '}
                    {session.statusLabel}
                </p>
            </div>
            <div className="flex items-center gap-2">
                {session.meetingUrl && (
                    <a
                        href={session.meetingUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-scholarly-blue px-3 text-xs font-bold whitespace-nowrap text-white hover:bg-scholarly-blue-dark"
                    >
                        <Video className="size-3.5" /> Join
                    </a>
                )}
                {session.canCancel && (
                    <button
                        type="button"
                        onClick={cancel}
                        className="h-9 rounded-lg border border-scholarly-border bg-scholarly-surface px-3 text-xs font-bold text-scholarly-slate hover:border-scholarly-coral hover:text-scholarly-coral-dark"
                    >
                        Cancel
                    </button>
                )}
            </div>
        </li>
    );
}

function MentorshipCard({ mentorship }: { mentorship: StudentMentorshipItem }) {
    const { mentor } = mentorship;

    const end = async () => {
        if (
            !(await confirmAction({
                title: `End your mentorship with ${mentor.name}?`,
                description:
                    'Upcoming sessions will be cancelled and messages turned off. You can ask to work together again later.',
                confirmLabel: 'End mentorship',
            }))
        ) {
            return;
        }

        router.delete(`/mentorships/${mentorship.id}`, {
            preserveScroll: true,
        });
    };

    const withdraw = async () => {
        if (
            !(await confirmAction({
                title: `Withdraw your request to ${mentor.name}?`,
                confirmLabel: 'Withdraw request',
            }))
        ) {
            return;
        }

        router.delete(`/mentorships/${mentorship.id}`, {
            preserveScroll: true,
        });
    };

    return (
        <article className="space-y-5 rounded-2xl border border-scholarly-border bg-scholarly-surface p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                    {mentor.avatarUrl ? (
                        <img
                            src={mentor.avatarUrl}
                            alt=""
                            className="size-12 shrink-0 rounded-full object-cover"
                        />
                    ) : (
                        <span
                            className={`flex size-12 shrink-0 items-center justify-center rounded-full text-sm font-bold ${toneClasses[mentor.tone]}`}
                        >
                            {mentor.initials}
                        </span>
                    )}
                    <div>
                        <h2 className="text-lg font-bold">
                            <Link
                                href={`/mentors/${mentor.id}`}
                                className="hover:text-scholarly-blue"
                            >
                                {mentor.name}
                            </Link>
                        </h2>
                        <p className="text-xs text-scholarly-slate">
                            {mentorship.statusLabel}
                            {mentor.headline ? ` · ${mentor.headline}` : ''}
                        </p>
                    </div>
                </div>
                {mentorship.hasStarted && (
                    <Link
                        href={`/messages?mentorship=${mentorship.id}`}
                        className="inline-flex h-10 items-center gap-2 rounded-xl border border-scholarly-border px-4 text-xs font-bold whitespace-nowrap hover:border-scholarly-blue hover:text-scholarly-blue"
                    >
                        <MessageCircle className="size-4" /> Messages
                        {mentorship.unread > 0 && ` (${mentorship.unread} new)`}
                    </Link>
                )}
            </div>

            {mentorship.goals && (
                <p className="text-sm leading-6 text-scholarly-slate">
                    {mentorship.goals}
                </p>
            )}

            {mentorship.isPending && (
                <p className="rounded-xl bg-scholarly-gold-soft px-4 py-3 text-sm text-scholarly-gold-dark">
                    {mentor.name} has not replied yet. You can message them and
                    book sessions once they accept.
                </p>
            )}

            {mentorship.status === 'declined' && (
                <div className="rounded-xl bg-scholarly-blue-white px-4 py-3 text-sm leading-6">
                    <p>
                        {mentorship.declineReason ??
                            `${mentor.name} could not take your request.`}
                    </p>
                    {mentorship.canAskAgainAt && (
                        <p className="text-scholarly-slate">
                            You can ask again from{' '}
                            {sessionDay(mentorship.canAskAgainAt)}.
                        </p>
                    )}
                </div>
            )}

            {mentorship.hasStarted && (
                <div>
                    <h3 className="text-sm font-bold">Sessions</h3>
                    {mentorship.sessions.length > 0 ? (
                        <ul className="mt-3 space-y-2">
                            {mentorship.sessions.map((session) => (
                                <SessionItem
                                    key={session.id}
                                    session={session}
                                />
                            ))}
                        </ul>
                    ) : (
                        <p className="mt-2 text-xs text-scholarly-slate">
                            No sessions booked yet.
                        </p>
                    )}
                </div>
            )}

            {mentorship.canReview && <RatingForm mentorship={mentorship} />}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-scholarly-border-soft pt-4">
                <Link
                    href={`/mentors/${mentor.id}#mentorship`}
                    className="text-xs font-bold text-scholarly-blue"
                >
                    {mentorship.canRequestSession
                        ? 'Request a session'
                        : mentorship.canRestart
                          ? 'Ask again'
                          : 'View mentor'}
                </Link>
                {mentorship.isPending && (
                    <button
                        type="button"
                        onClick={withdraw}
                        className="text-xs font-bold text-scholarly-slate hover:text-scholarly-coral-dark"
                    >
                        Withdraw request
                    </button>
                )}
                {mentorship.canEnd && (
                    <button
                        type="button"
                        onClick={end}
                        className="text-xs font-bold text-scholarly-slate hover:text-scholarly-coral-dark"
                    >
                        End mentorship
                    </button>
                )}
            </div>
        </article>
    );
}

export default function MyMentors({ mentorships }: MyMentorsProps) {
    return (
        <>
            <Head title="My mentors" />
            <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6 lg:p-8">
                <div className="mx-auto max-w-4xl space-y-6">
                    <PageHeader
                        title="My mentors"
                        description="Your mentorships and sessions. Times are shown in your time zone."
                    >
                        <Link
                            href="/mentors"
                            className="inline-flex h-11 items-center rounded-xl bg-scholarly-blue px-5 text-sm font-bold whitespace-nowrap text-white hover:bg-scholarly-blue-dark"
                        >
                            Find a mentor
                        </Link>
                    </PageHeader>
                    {mentorships.map((mentorship) => (
                        <MentorshipCard
                            key={mentorship.id}
                            mentorship={mentorship}
                        />
                    ))}
                    {mentorships.length === 0 && (
                        <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-12 text-center">
                            <UsersRound className="mx-auto size-9 text-scholarly-blue" />
                            <p className="mt-4 font-display text-2xl">
                                You have no mentors yet.
                            </p>
                            <p className="mt-2 text-sm text-scholarly-slate">
                                Browse mentors and send a request to get
                                started.
                            </p>
                        </section>
                    )}
                </div>
            </div>
        </>
    );
}

MyMentors.layout = () => ({
    breadcrumbs: [{ title: 'My mentors', href: '/mentorships' }],
});
