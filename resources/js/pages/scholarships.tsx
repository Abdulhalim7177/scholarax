import { Head, router } from '@inertiajs/react';
import { Bookmark, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';

import { useSearchFilters } from '@/hooks/use-search-filters';
import FiltersPanel from '@/layouts/scholarships/filters-panel';
import Pagination from '@/layouts/scholarships/pagination';
import ScholarshipCard from '@/layouts/scholarships/scholarship-card';
import ScholarshipsHeader from '@/layouts/scholarships/scholarships-header';
import type { ScholarshipIndexProps, ScholarshipSummary } from '@/types/domain';

export default function Scholarships({
    scholarships,
    filters,
    options,
    savedCount,
}: ScholarshipIndexProps) {
    const { query, setQuery, applyFilters } = useSearchFilters(
        '/scholarships',
        filters,
        { sort: 'soonest' },
    );
    const [showFilters, setShowFilters] = useState(false);

    const resetFilters = () => {
        setQuery('');
        applyFilters({
            q: '',
            country: '',
            level: '',
            field: '',
            funding: false,
            saved: false,
            sort: 'soonest',
        });
    };

    const toggleSaved = (scholarship: ScholarshipSummary) => {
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

    const panelProps = {
        country: filters.country,
        level: filters.level,
        field: filters.field,
        fundingOnly: filters.funding,
        countries: options.countries,
        levels: options.levels,
        fields: options.fields,
        onCountryChange: (value: string) => applyFilters({ country: value }),
        onLevelChange: (value: string) => applyFilters({ level: value }),
        onFieldChange: (value: string) => applyFilters({ field: value }),
        onFundingOnlyChange: (value: boolean) =>
            applyFilters({ funding: value }),
        onReset: resetFilters,
    };

    return (
        <>
            <Head title="Find scholarships" />
            <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6 lg:p-8">
                <div className="mx-auto max-w-7xl space-y-6">
                    <ScholarshipsHeader
                        query={query}
                        onQueryChange={setQuery}
                        onOpenFilters={() => setShowFilters(true)}
                    />

                    {showFilters && (
                        <div
                            className="fixed inset-0 z-50 flex items-end bg-scholarly-navy/30 p-4 backdrop-blur-sm lg:hidden"
                            onClick={() => setShowFilters(false)}
                        >
                            <div
                                className="w-full"
                                onClick={(event) => event.stopPropagation()}
                            >
                                <FiltersPanel {...panelProps} mobile />
                                <button
                                    type="button"
                                    onClick={() => setShowFilters(false)}
                                    className="mt-3 h-11 w-full rounded-xl bg-scholarly-blue text-sm font-bold text-white"
                                >
                                    Show {scholarships.total} results
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
                        <div className="hidden lg:block">
                            <FiltersPanel {...panelProps} />
                        </div>
                        <main>
                            <div className="mb-5 flex flex-wrap items-center gap-2">
                                <div className="mr-auto w-full sm:w-auto">
                                    <p className="mr-auto text-sm text-scholarly-slate">
                                        <span className="font-bold text-scholarly-navy">
                                            {scholarships.total} scholarships
                                        </span>{' '}
                                        matched to your search
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    aria-pressed={filters.saved}
                                    onClick={() =>
                                        applyFilters({ saved: !filters.saved })
                                    }
                                    className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-bold whitespace-nowrap transition ${filters.saved ? 'border-scholarly-blue bg-scholarly-blue-soft text-scholarly-blue' : 'border-scholarly-border bg-scholarly-surface text-scholarly-slate hover:border-scholarly-blue hover:text-scholarly-blue'}`}
                                >
                                    <Bookmark
                                        className={`size-3.5 ${filters.saved ? 'fill-current' : ''}`}
                                    />
                                    Saved ({savedCount})
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        applyFilters({
                                            sort:
                                                filters.sort === 'soonest'
                                                    ? 'latest'
                                                    : 'soonest',
                                        })
                                    }
                                    className="inline-flex items-center gap-2 rounded-lg border border-scholarly-border bg-scholarly-surface px-3 py-2 text-xs font-bold whitespace-nowrap text-scholarly-slate transition hover:border-scholarly-blue hover:text-scholarly-blue"
                                >
                                    <SlidersHorizontal className="size-3.5" />
                                    Sort:{' '}
                                    {filters.sort === 'soonest'
                                        ? 'Deadline soonest'
                                        : 'Deadline latest'}
                                </button>
                            </div>
                            {scholarships.data.length > 0 ? (
                                <>
                                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                                        {scholarships.data.map(
                                            (scholarship) => (
                                                <ScholarshipCard
                                                    key={scholarship.id}
                                                    scholarship={scholarship}
                                                    onToggleSaved={toggleSaved}
                                                />
                                            ),
                                        )}
                                    </div>
                                    <Pagination paginator={scholarships} />
                                </>
                            ) : (
                                <div className="rounded-2xl border border-dashed border-scholarly-border-strong bg-scholarly-surface px-6 py-16 text-center">
                                    <p className="font-display text-2xl text-scholarly-navy">
                                        No scholarships found yet.
                                    </p>
                                    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-scholarly-slate">
                                        Try broadening your search or resetting
                                        the filters. There are many more
                                        opportunities waiting to be added.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={resetFilters}
                                        className="mt-5 rounded-lg bg-scholarly-blue px-4 py-2.5 text-sm font-bold text-white hover:bg-scholarly-blue-hover"
                                    >
                                        Clear filters
                                    </button>
                                </div>
                            )}
                        </main>
                    </div>
                </div>
            </div>
        </>
    );
}

Scholarships.layout = () => ({
    breadcrumbs: [{ title: 'Find scholarships', href: '/scholarships' }],
});
