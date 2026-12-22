import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    BadgeCheck,
    CalendarClock,
    Globe2,
    Mail,
    Star,
    UsersRound,
    XCircle,
} from 'lucide-react';
import { useState } from 'react';

import { adminToneClasses } from '@/lib/admin-tones';
import { relativeTime } from '@/lib/format';
import type { AdminMentorDetailProps } from '@/types/domain';

const statusClasses: Record<string, string> = {
    verified: 'bg-scholarly-teal-soft text-scholarly-teal-dark',
    pending: 'bg-scholarly-gold-soft text-scholarly-gold-dark',
    rejected: 'bg-scholarly-coral-soft text-scholarly-coral-dark',
};

export default function AdminMentorDetail({
    mentor,
    expertise,
    availabilitySlots,
    learners,
    reviews,
    reports,
}: AdminMentorDetailProps) {
    const [note, setNote] = useState(mentor.verificationNote ?? '');

    const verify = () => {
        router.post(
            `/admin-mentors/${mentor.id}/verify`,
            {},
            { preserveScroll: true },
        );
    };

    const reject = () => {
        router.post(
            `/admin-mentors/${mentor.id}/reject`,
            { note },
            { preserveScroll: true },
        );
    };

    const toggleFeature = () => {
        router.post(
            `/admin-mentors/${mentor.id}/feature`,
            {},
            { preserveScroll: true },
        );
    };

    return (
        <>
            <Head title={mentor.name} />
            <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6 lg:p-8">
                <div className="mx-auto max-w-7xl space-y-7">
                    <Link
                        href="/admin-mentors"
                        className="inline-flex items-center gap-2 text-sm font-bold text-scholarly-slate hover:text-scholarly-blue"
                    >
                        <ArrowLeft className="size-4" /> Back to mentors
                    </Link>

                    <header className="flex flex-col gap-5 border-b border-scholarly-border pb-6 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex items-center gap-4">
                            <span
                                className={`flex size-16 items-center justify-center rounded-2xl text-lg font-bold ${adminToneClasses[mentor.tone]}`}
                            >
                                {mentor.initials}
                            </span>
                            <div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <h1 className="font-display text-3xl tracking-[-0.03em] sm:text-4xl">
                                        {mentor.name}
                                    </h1>
                                    {mentor.isFeatured && (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-scholarly-gold-soft px-2.5 py-1 text-xs font-bold text-scholarly-gold-dark">
                                            <Star className="size-3 fill-current" />
                                            Featured
                                        </span>
                                    )}
                                </div>
                                <p className="mt-1 text-sm text-scholarly-slate">
                                    {mentor.headline ?? 'Mentor profile'}
                                </p>
                                <div className="mt-3 flex flex-wrap items-center gap-2">
                                    <span
                                        className={`rounded-full px-2.5 py-1 text-xs font-bold ${statusClasses[mentor.status] ?? 'bg-scholarly-blue-soft text-scholarly-blue'}`}
                                    >
                                        {mentor.statusLabel}
                                    </span>
                                    <a
                                        href={`mailto:${mentor.email}`}
                                        className="inline-flex items-center gap-1 text-xs font-semibold text-scholarly-slate hover:text-scholarly-blue"
                                    >
                                        <Mail className="size-3.5" />
                                        {mentor.email}
                                    </a>
                                </div>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={toggleFeature}
                                className="inline-flex h-10 items-center gap-2 rounded-xl border border-scholarly-border bg-white px-4 text-xs font-bold hover:border-scholarly-gold hover:text-scholarly-gold-dark"
                            >
                                <Star className="size-4" />
                                {mentor.isFeatured ? 'Unfeature' : 'Feature'}
                            </button>
                            {mentor.status !== 'verified' && (
                                <button
                                    type="button"
                                    onClick={verify}
                                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-scholarly-teal px-4 text-xs font-bold text-white hover:bg-scholarly-teal-dark"
                                >
                                    <BadgeCheck className="size-4" /> Verify
                                </button>
                            )}
                        </div>
                    </header>

                    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <Stat
                            label="Average rating"
                            value={
                                mentor.rating === null
                                    ? '—'
                                    : `${mentor.rating} / 5`
                            }
                        />
                        <Stat
                            label="Published reviews"
                            value={String(mentor.reviews)}
                        />
                        <Stat
                            label="Active learners"
                            value={String(mentor.learners)}
                        />
                        <Stat
                            label="Sessions delivered"
                            value={String(mentor.sessions)}
                        />
                    </section>

                    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
                        <div className="space-y-6">
                            <section className="rounded-2xl border border-scholarly-border bg-white p-6 shadow-sm">
                                <h2 className="text-lg font-bold">About</h2>
                                <p className="mt-3 text-sm leading-6 text-scholarly-slate">
                                    {mentor.bio ?? 'No biography provided yet.'}
                                </p>
                                <dl className="mt-5 grid gap-4 sm:grid-cols-2">
                                    <Detail
                                        label="Organization"
                                        value={mentor.organization ?? '—'}
                                    />
                                    <Detail
                                        label="Country"
                                        value={mentor.country ?? '—'}
                                    />
                                    <Detail
                                        label="Experience"
                                        value={
                                            mentor.yearsExperience === null
                                                ? '—'
                                                : `${mentor.yearsExperience} years`
                                        }
                                    />
                                    <Detail
                                        label="Availability"
                                        value={mentor.availabilityLabel}
                                    />
                                    <Detail
                                        label="Response time"
                                        value={mentor.responseTime}
                                    />
                                    <Detail
                                        label="Languages"
                                        value={
                                            mentor.languages.length === 0
                                                ? '—'
                                                : mentor.languages.join(', ')
                                        }
                                    />
                                </dl>
                                <div className="mt-5 flex flex-wrap gap-3 text-xs font-semibold">
                                    {mentor.linkedinUrl !== null && (
                                        <a
                                            href={mentor.linkedinUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-1 text-scholarly-blue"
                                        >
                                            <Globe2 className="size-3.5" />
                                            LinkedIn
                                        </a>
                                    )}
                                    {mentor.websiteUrl !== null && (
                                        <a
                                            href={mentor.websiteUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-1 text-scholarly-blue"
                                        >
                                            <Globe2 className="size-3.5" />
                                            Website
                                        </a>
                                    )}
                                </div>
                                {expertise.length > 0 && (
                                    <div className="mt-5 flex flex-wrap gap-2">
                                        {expertise.map((tag) => (
                                            <span
                                                key={tag.id}
                                                className="rounded-full bg-scholarly-blue-soft px-2.5 py-1 text-xs font-bold text-scholarly-blue"
                                            >
                                                {tag.name}
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </section>

                            <section className="rounded-2xl border border-scholarly-border bg-white p-6 shadow-sm">
                                <h2 className="flex items-center gap-2 text-lg font-bold">
                                    <CalendarClock className="size-4 text-scholarly-blue" />
                                    Availability
                                </h2>
                                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                                    {availabilitySlots.map((slot) => (
                                        <div
                                            key={slot.id}
                                            className="flex items-center justify-between rounded-lg bg-scholarly-blue-white px-3 py-2 text-xs"
                                        >
                                            <span className="font-bold">
                                                {slot.weekdayLabel}
                                            </span>
                                            <span className="text-scholarly-slate">
                                                {slot.startTime}–{slot.endTime}
                                            </span>
                                            {!slot.isActive && (
                                                <span className="text-[10px] font-bold text-scholarly-slate-light uppercase">
                                                    Paused
                                                </span>
                                            )}
                                        </div>
                                    ))}
                                    {availabilitySlots.length === 0 && (
                                        <p className="text-sm text-scholarly-slate">
                                            No availability slots configured.
                                        </p>
                                    )}
                                </div>
                            </section>

                            <section className="rounded-2xl border border-scholarly-border bg-white p-6 shadow-sm">
                                <h2 className="flex items-center gap-2 text-lg font-bold">
                                    <UsersRound className="size-4 text-scholarly-blue" />
                                    Learners
                                </h2>
                                <div className="mt-4 divide-y divide-scholarly-border-soft">
                                    {learners.map((learner) => (
                                        <div
                                            key={learner.id}
                                            className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                                        >
                                            <div>
                                                <Link
                                                    href={
                                                        learner.userId === null
                                                            ? '#'
                                                            : `/admin-users/${learner.userId}`
                                                    }
                                                    className="text-sm font-bold hover:text-scholarly-blue"
                                                >
                                                    {learner.name}
                                                </Link>
                                                <p className="mt-0.5 text-xs text-scholarly-slate">
                                                    {learner.goal ??
                                                        learner.statusLabel}
                                                </p>
                                            </div>
                                            <span className="text-xs font-bold text-scholarly-slate">
                                                {learner.statusLabel}
                                            </span>
                                        </div>
                                    ))}
                                    {learners.length === 0 && (
                                        <p className="py-6 text-sm text-scholarly-slate">
                                            No learners yet.
                                        </p>
                                    )}
                                </div>
                            </section>

                            <section className="rounded-2xl border border-scholarly-border bg-white p-6 shadow-sm">
                                <h2 className="text-lg font-bold">Reviews</h2>
                                <div className="mt-4 space-y-4">
                                    {reviews.map((review) => (
                                        <div
                                            key={review.id}
                                            className="rounded-xl bg-scholarly-blue-white p-4"
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm font-bold">
                                                    {review.student}
                                                </span>
                                                <span className="inline-flex items-center gap-1 text-xs font-bold text-scholarly-gold-dark">
                                                    <Star className="size-3 fill-current" />
                                                    {review.rating}
                                                </span>
                                            </div>
                                            {review.comment !== null && (
                                                <p className="mt-2 text-sm text-scholarly-slate">
                                                    {review.comment}
                                                </p>
                                            )}
                                            <p className="mt-2 text-[11px] text-scholarly-slate-light">
                                                {review.published
                                                    ? 'Published'
                                                    : 'Hidden'}{' '}
                                                ·{' '}
                                                {relativeTime(review.createdAt)}
                                            </p>
                                        </div>
                                    ))}
                                    {reviews.length === 0 && (
                                        <p className="text-sm text-scholarly-slate">
                                            No reviews yet.
                                        </p>
                                    )}
                                </div>
                            </section>
                        </div>

                        <div className="space-y-6">
                            <section className="rounded-2xl border border-scholarly-border bg-white p-6 shadow-sm">
                                <h2 className="text-lg font-bold">
                                    Verification decision
                                </h2>
                                <dl className="mt-4 space-y-3">
                                    <Detail
                                        label="Verified at"
                                        value={
                                            mentor.verifiedAt === null
                                                ? 'Not verified'
                                                : relativeTime(
                                                      mentor.verifiedAt,
                                                  )
                                        }
                                    />
                                    <Detail
                                        label="Joined"
                                        value={relativeTime(mentor.joinedAt)}
                                    />
                                </dl>
                                {mentor.verificationNote !== null && (
                                    <p className="mt-3 rounded-lg bg-scholarly-coral-soft px-3 py-2 text-xs text-scholarly-coral-dark">
                                        {mentor.verificationNote}
                                    </p>
                                )}
                                <label className="mt-4 block">
                                    <span className="mb-2 block text-xs font-bold">
                                        Rejection note
                                    </span>
                                    <textarea
                                        value={note}
                                        onChange={(event) =>
                                            setNote(event.target.value)
                                        }
                                        rows={3}
                                        placeholder="Tell the mentor what needs attention."
                                        className="w-full rounded-lg border border-scholarly-border bg-scholarly-blue-white px-3 py-2 text-xs outline-none focus:border-scholarly-blue"
                                    />
                                </label>
                                <button
                                    type="button"
                                    onClick={reject}
                                    className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-scholarly-coral/40 text-xs font-bold text-scholarly-coral-dark hover:border-scholarly-coral"
                                >
                                    <XCircle className="size-4" /> Reject
                                    verification
                                </button>
                            </section>

                            <section className="rounded-2xl border border-scholarly-border bg-white p-6 shadow-sm">
                                <h2 className="text-lg font-bold">
                                    Reports against mentor
                                </h2>
                                <div className="mt-4 space-y-3">
                                    {reports.map((report) => (
                                        <div
                                            key={report.id}
                                            className="rounded-lg bg-scholarly-blue-white p-3"
                                        >
                                            <p className="text-xs font-bold">
                                                {report.reasonLabel} ·{' '}
                                                {report.statusLabel}
                                            </p>
                                            {report.details !== null && (
                                                <p className="mt-1 text-xs text-scholarly-slate">
                                                    {report.details}
                                                </p>
                                            )}
                                            <p className="mt-1 text-[11px] text-scholarly-slate-light">
                                                {report.reporter} ·{' '}
                                                {relativeTime(report.createdAt)}
                                            </p>
                                        </div>
                                    ))}
                                    {reports.length === 0 && (
                                        <p className="text-sm text-scholarly-slate">
                                            No reports filed.
                                        </p>
                                    )}
                                </div>
                            </section>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

function Stat({ label, value }: { label: string; value: string }) {
    return (
        <div className="rounded-2xl border border-scholarly-border bg-white p-5 shadow-sm">
            <p className="text-3xl font-bold">{value}</p>
            <p className="mt-1 text-sm font-semibold">{label}</p>
        </div>
    );
}

function Detail({ label, value }: { label: string; value: string }) {
    return (
        <div>
            <dt className="text-[11px] font-bold tracking-[0.1em] text-scholarly-slate uppercase">
                {label}
            </dt>
            <dd className="mt-1 text-sm font-semibold">{value}</dd>
        </div>
    );
}

AdminMentorDetail.layout = () => ({
    breadcrumbs: [{ title: 'Mentors', href: '/admin-mentors' }],
});
