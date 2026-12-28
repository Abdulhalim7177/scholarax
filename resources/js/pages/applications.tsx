import { Head, Link } from '@inertiajs/react';
import { Plus, Search } from 'lucide-react';

import { useSearchFilters } from '@/hooks/use-search-filters';
import ApplicationCard from '@/layouts/applications/application-card';
import ApplicationSummary from '@/layouts/applications/application-summary';
import Pagination from '@/layouts/scholarships/pagination';
import type { ApplicationIndexProps } from '@/types/domain';
import PageHeader from '@/components/page-header';
import StatStrip, { Stat } from '@/components/stat-strip';

export default function Applications({
    applications,
    filters,
    statuses,
    stats,
    summary,
}: ApplicationIndexProps) {
    const { query, setQuery, applyFilters } = useSearchFilters(
        '/applications',
        filters,
    );

    const statCards = [
        {
            value: stats.total,
            label: 'Total applications',
            note: 'Every opportunity you are tracking',
        },
        {
            value: stats.draft,
            label: 'Draft in progress',
            note: 'Ready for your next step',
        },
        {
            value: stats.in_review,
            label: 'Being reviewed',
            note: 'Your work is moving',
        },
        {
            value: stats.offer_received,
            label: 'Offer received',
            note: 'A moment worth celebrating',
        },
    ];

    return (
        <>
            <Head title="My applications" />
            <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6 lg:p-8">
                <div className="mx-auto max-w-7xl space-y-6">
                    <PageHeader
                        title="My applications"
                        description="Keep every opportunity moving forward, from your first draft to the final decision."
                    >
                        <Link
                            href="/scholarships"
                            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-scholarly-border bg-scholarly-surface px-4 text-sm font-bold whitespace-nowrap text-scholarly-slate transition hover:border-scholarly-blue hover:text-scholarly-blue"
                        >
                            Find a scholarship
                        </Link>
                        <Link
                            href="/applications/create"
                            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-scholarly-blue px-4 text-sm font-bold whitespace-nowrap text-white transition hover:bg-scholarly-blue-dark"
                        >
                            <Plus className="size-4" /> Add application
                        </Link>
                    </PageHeader>

                    <StatStrip>
                        {statCards.map((card) => (
                            <Stat
                                key={card.label}
                                label={card.label}
                                value={card.value}
                                note={card.note}
                            />
                        ))}
                    </StatStrip>

                    <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_320px]">
                        <main>
                            <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <h2 className="text-lg font-bold tracking-[-0.01em] text-scholarly-navy">
                                        Your applications
                                    </h2>
                                    <p className="mt-1 text-sm text-scholarly-slate">
                                        Pick up where you left off.
                                    </p>
                                </div>
                                <label className="relative w-full sm:w-auto">
                                    <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-scholarly-slate-light" />
                                    <input
                                        aria-label="Search applications"
                                        value={query}
                                        onChange={(event) =>
                                            setQuery(event.target.value)
                                        }
                                        placeholder="Search applications"
                                        className="h-10 w-full rounded-lg border border-scholarly-border bg-scholarly-surface pr-3 pl-9 text-xs font-semibold text-scholarly-navy outline-none focus:border-scholarly-blue focus:ring-4 focus:ring-scholarly-blue-soft sm:w-64"
                                    />
                                </label>
                            </div>

                            <div className="mb-6 flex w-fit max-w-full gap-1 overflow-x-auto rounded-xl bg-scholarly-sky/60 p-1">
                                {statuses.map((filter) => (
                                    <button
                                        key={filter.value || 'all'}
                                        type="button"
                                        onClick={() =>
                                            applyFilters({
                                                q: filters.q,
                                                status: filter.value,
                                            })
                                        }
                                        className={`rounded-lg px-3 py-2 text-xs font-bold whitespace-nowrap transition sm:px-4 ${filters.status === filter.value ? 'bg-scholarly-surface text-scholarly-navy shadow-sm' : 'text-scholarly-slate hover:text-scholarly-navy'}`}
                                    >
                                        {filter.label}
                                    </button>
                                ))}
                            </div>

                            <div className="space-y-5">
                                {applications.data.map((application) => (
                                    <ApplicationCard
                                        key={application.id}
                                        application={application}
                                    />
                                ))}
                            </div>

                            {applications.data.length === 0 && (
                                <div className="rounded-2xl border border-dashed border-scholarly-border-strong bg-scholarly-surface p-10 text-center">
                                    <p className="text-lg font-bold text-scholarly-navy">
                                        No applications found
                                    </p>
                                    <p className="mx-auto mt-2 max-w-md text-sm text-scholarly-slate">
                                        {filters.q || filters.status
                                            ? 'Try adjusting your search or status filter.'
                                            : 'Start your first application to track documents, tasks, and deadlines in one place.'}
                                    </p>
                                    <Link
                                        href="/applications/create"
                                        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-scholarly-blue px-4 py-2.5 text-sm font-bold whitespace-nowrap text-white"
                                    >
                                        <Plus className="size-4" /> Start an
                                        application
                                    </Link>
                                </div>
                            )}

                            <Pagination paginator={applications} />
                        </main>
                        <ApplicationSummary summary={summary} />
                    </div>
                </div>
            </div>
        </>
    );
}

Applications.layout = () => ({
    breadcrumbs: [{ title: 'My applications', href: '/applications' }],
});
