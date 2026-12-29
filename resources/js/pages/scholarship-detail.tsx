import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowUpRight,
    Bookmark,
    CalendarDays,
    CheckCircle2,
    GraduationCap,
    MapPin,
} from 'lucide-react';

import ReportButton from '@/components/report-button';
import type { ScholarshipShowProps } from '@/types/domain';

export default function ScholarshipDetail({
    scholarship,
    application,
}: ScholarshipShowProps) {
    const { check } = scholarship;
    const needsCare = check.isStale || check.linkProblem;

    const toggleSaved = () => {
        const requestOptions = {
            preserveScroll: true,
            preserveState: true,
        };

        if (scholarship.saved) {
            router.delete(
                `/saved-scholarships/${scholarship.slug}`,
                requestOptions,
            );

            return;
        }

        router.post(
            `/saved-scholarships/${scholarship.slug}`,
            {},
            requestOptions,
        );
    };

    return (
        <>
            <Head title={scholarship.title} />
            <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6 lg:p-8">
                <div className="mx-auto max-w-5xl space-y-6">
                    <Link
                        href="/scholarships"
                        className="inline-flex items-center gap-2 text-sm font-semibold text-scholarly-blue hover:text-scholarly-blue-dark"
                    >
                        <ArrowLeft className="size-4" /> Back to scholarships
                    </Link>

                    <header className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-6 sm:p-8">
                        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                            <div>
                                <p className="text-sm font-semibold text-scholarly-blue">
                                    {scholarship.provider}
                                </p>
                                <h1 className="mt-2 font-display text-3xl tracking-[-0.03em] sm:text-4xl">
                                    {scholarship.title}
                                </h1>
                                <p className="mt-3 max-w-2xl text-sm leading-6 text-scholarly-slate">
                                    {scholarship.summary ??
                                        scholarship.description}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={toggleSaved}
                                className={`inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-bold transition ${
                                    scholarship.saved
                                        ? 'border-scholarly-gold-dark bg-scholarly-gold-soft text-scholarly-gold-dark'
                                        : 'border-scholarly-border text-scholarly-slate hover:border-scholarly-blue hover:text-scholarly-blue'
                                }`}
                            >
                                <Bookmark
                                    className={`size-4 ${scholarship.saved ? 'fill-current' : ''}`}
                                />
                                {scholarship.saved ? 'Saved' : 'Save'}
                            </button>
                        </div>

                        <div className="mt-6 flex flex-wrap gap-2">
                            <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full bg-scholarly-teal-soft px-3 py-1.5 text-xs font-bold whitespace-nowrap text-scholarly-teal-dark">
                                {scholarship.funding}
                            </span>
                            <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
                                    (scholarship.daysLeft ?? 99) <= 14
                                        ? 'bg-scholarly-coral-soft text-scholarly-coral-dark'
                                        : 'bg-scholarly-blue-soft text-scholarly-blue'
                                }`}
                            >
                                <CalendarDays className="size-3.5" />
                                {scholarship.deadlineLabel}
                                {scholarship.deadline
                                    ? ` · ${scholarship.deadline}`
                                    : ''}
                            </span>
                        </div>

                        <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-scholarly-border-soft pt-5 text-sm sm:grid-cols-3">
                            <div>
                                <dt className="flex items-center gap-2 text-xs font-bold text-scholarly-slate">
                                    <MapPin className="size-3.5 text-scholarly-blue" />
                                    Destination
                                </dt>
                                <dd className="mt-1.5 font-semibold">
                                    {scholarship.country}
                                </dd>
                            </div>
                            <div>
                                <dt className="flex items-center gap-2 text-xs font-bold text-scholarly-slate">
                                    <GraduationCap className="size-3.5 text-scholarly-blue" />
                                    Study level
                                </dt>
                                <dd className="mt-1.5 font-semibold">
                                    {scholarship.level}
                                </dd>
                            </div>
                            <div>
                                <dt className="flex items-center gap-2 text-xs font-bold text-scholarly-slate">
                                    <CheckCircle2 className="size-3.5 text-scholarly-blue" />
                                    Field of study
                                </dt>
                                <dd className="mt-1.5 font-semibold">
                                    {scholarship.field}
                                </dd>
                            </div>
                        </dl>
                    </header>

                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.8fr)]">
                        <div className="space-y-6">
                            <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-6">
                                <h2 className="text-lg font-bold tracking-[-0.01em]">
                                    About this scholarship
                                </h2>
                                <p className="mt-3 text-sm leading-7 whitespace-pre-line text-scholarly-slate">
                                    {scholarship.description}
                                </p>
                            </section>

                            {scholarship.eligibility && (
                                <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-6">
                                    <h2 className="text-lg font-bold tracking-[-0.01em]">
                                        Eligibility
                                    </h2>
                                    <p className="mt-3 text-sm leading-7 text-scholarly-slate">
                                        {scholarship.eligibility}
                                    </p>
                                </section>
                            )}

                            {scholarship.requiredDocuments.length > 0 && (
                                <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-6">
                                    <h2 className="text-lg font-bold tracking-[-0.01em]">
                                        Required documents
                                    </h2>
                                    <ul className="mt-4 space-y-2">
                                        {scholarship.requiredDocuments.map(
                                            (document) => (
                                                <li
                                                    key={document}
                                                    className="flex items-start gap-2 text-sm text-scholarly-slate"
                                                >
                                                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-scholarly-teal" />
                                                    {document}
                                                </li>
                                            ),
                                        )}
                                    </ul>
                                </section>
                            )}
                        </div>

                        <aside className="space-y-4">
                            <div className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-6">
                                <p className="text-xs font-bold text-scholarly-slate">
                                    Deadline
                                </p>
                                <p className="mt-2 text-2xl font-bold">
                                    {scholarship.deadline ?? 'Rolling'}
                                </p>
                                <p className="mt-1 text-sm text-scholarly-slate">
                                    {scholarship.deadlineLabel}
                                </p>

                                {application ? (
                                    <div className="mt-5 space-y-3">
                                        <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full bg-scholarly-teal-soft px-3 py-1.5 text-xs font-bold whitespace-nowrap text-scholarly-teal-dark">
                                            {application.statusLabel}
                                        </span>
                                        <Link
                                            href={`/applications/${application.id}`}
                                            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-scholarly-blue px-4 text-sm font-bold whitespace-nowrap text-white transition hover:bg-scholarly-blue-dark"
                                        >
                                            Continue application
                                        </Link>
                                    </div>
                                ) : !scholarship.isOpen ? (
                                    <p className="mt-5 rounded-xl bg-scholarly-coral-soft p-4 text-sm font-semibold text-scholarly-coral-dark">
                                        This scholarship is closed to new
                                        applications.
                                    </p>
                                ) : (
                                    <Link
                                        href={`/applications/create?scholarship=${scholarship.id}`}
                                        className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-scholarly-blue px-4 text-sm font-bold whitespace-nowrap text-white transition hover:bg-scholarly-blue-dark"
                                    >
                                        Start application
                                    </Link>
                                )}

                                {scholarship.applicationUrl ? (
                                    <a
                                        href={scholarship.applicationUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-scholarly-blue px-4 text-sm font-bold whitespace-nowrap text-scholarly-blue transition hover:bg-scholarly-blue-soft"
                                    >
                                        {scholarship.isOpen
                                            ? 'Apply on the official site'
                                            : 'Visit the official site'}
                                        <ArrowUpRight className="size-4" />
                                    </a>
                                ) : (
                                    <p className="mt-3 text-sm text-scholarly-slate">
                                        We do not have an official link for this
                                        scholarship yet.
                                    </p>
                                )}
                            </div>

                            <section
                                aria-labelledby="listing-check"
                                className={`rounded-2xl border p-5 text-sm leading-6 ${needsCare ? 'border-scholarly-gold bg-scholarly-gold-soft' : 'border-scholarly-border bg-scholarly-surface'}`}
                            >
                                <h2 id="listing-check" className="font-bold">
                                    {check.checkedOn
                                        ? `Last checked on ${check.checkedOn}`
                                        : 'Not checked yet'}
                                </h2>
                                <p className="mt-1">
                                    {check.linkProblem
                                        ? 'The official link may not be working. Search for the scholarship by name and confirm the details before you apply.'
                                        : check.isStale
                                          ? 'Details may have changed since then. Confirm the deadline and requirements on the official site before you apply.'
                                          : 'We compared this listing with the official site. Confirm the deadline there before you apply.'}
                                </p>
                                <ReportButton
                                    type="scholarship"
                                    id={scholarship.id}
                                    label="Something’s wrong"
                                    title="What is wrong with this listing?"
                                    description="Tell us what is out of date or incorrect, and we will check it."
                                    defaultReason="misinformation"
                                    detailsPlaceholder="For example: the deadline is now 3 March."
                                    className="mt-3 text-sm font-bold text-scholarly-blue hover:underline"
                                />
                            </section>
                        </aside>
                    </div>
                </div>
            </div>
        </>
    );
}

ScholarshipDetail.layout = (props: ScholarshipShowProps) => ({
    breadcrumbs: [
        { title: 'Find scholarships', href: '/scholarships' },
        {
            title: props.scholarship.title,
            href: `/scholarships/${props.scholarship.slug}`,
        },
    ],
});
