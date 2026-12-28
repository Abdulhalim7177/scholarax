import { Head, Link } from '@inertiajs/react';
import { Search, Star } from 'lucide-react';
import { useState } from 'react';

import { useSearchFilters } from '@/hooks/use-search-filters';
import { firstNameOf } from '@/lib/format';
import MentorCard from '@/layouts/mentors/mentor-card';
import MentorFilters from '@/layouts/mentors/mentor-filters';
import Pagination from '@/layouts/scholarships/pagination';
import type { MentorDirectoryProps } from '@/types/domain';
import PageHeader from '@/components/page-header';
import StatStrip, { Stat } from '@/components/stat-strip';

export default function Mentors({
    mentors,
    filters,
    options,
    stats,
    recommended,
}: MentorDirectoryProps) {
    const { query, setQuery, applyFilters } = useSearchFilters(
        '/mentors',
        filters,
    );
    const [showFilters, setShowFilters] = useState(false);

    const resetFilters = () => {
        setQuery('');
        applyFilters({
            q: '',
            expertise: '',
            country: '',
            availability: false,
        });
    };

    const filterProps = {
        expertise: filters.expertise,
        country: filters.country,
        availabilityOnly: filters.availability,
        expertiseOptions: options.expertise,
        countryOptions: options.countries,
        onExpertiseChange: (value: string) =>
            applyFilters({ expertise: value }),
        onCountryChange: (value: string) => applyFilters({ country: value }),
        onAvailabilityChange: (value: boolean) =>
            applyFilters({ availability: value }),
        onReset: resetFilters,
    };

    return (
        <>
            <Head title="Mentors" />
            <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6 lg:p-8">
                <div className="mx-auto max-w-7xl space-y-6">
                    <PageHeader
                        title="Meet your mentors"
                        description="Connect with people who have walked the scholarship journey and can help you move forward with confidence."
                    >
                        <div className="flex w-full gap-2 md:w-80 lg:w-96">
                            <label className="relative block flex-1">
                                <span className="sr-only">Search mentors</span>
                                <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-scholarly-slate-light" />
                                <input
                                    value={query}
                                    onChange={(event) =>
                                        setQuery(event.target.value)
                                    }
                                    placeholder="Search by name or expertise"
                                    className="h-12 w-full rounded-xl border border-scholarly-border bg-scholarly-surface pr-4 pl-11 text-sm text-scholarly-navy transition outline-none placeholder:text-scholarly-slate-light focus:border-scholarly-blue focus:ring-4 focus:ring-scholarly-blue-soft"
                                />
                            </label>
                            <button
                                type="button"
                                onClick={() => setShowFilters(true)}
                                className="inline-flex h-12 shrink-0 items-center rounded-xl border border-scholarly-border bg-scholarly-surface px-4 text-sm font-semibold whitespace-nowrap text-scholarly-navy lg:hidden"
                            >
                                Filter
                            </button>
                        </div>
                    </PageHeader>

                    {recommended && (
                        <section className="flex flex-col gap-4 rounded-2xl bg-scholarly-navy p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:gap-8">
                            <div className="min-w-0">
                                <p className="text-sm text-scholarly-navy-muted">
                                    {recommended.featured
                                        ? 'Recommended mentor'
                                        : 'Top rated mentor'}
                                </p>
                                <h2 className="mt-1 font-display text-2xl">
                                    {recommended.name}
                                </h2>
                                <p className="mt-1 text-sm text-scholarly-navy-muted">
                                    {recommended.headline}
                                </p>
                            </div>
                            <Link
                                href={`/mentors/${recommended.id}`}
                                className="w-fit shrink-0 rounded-xl bg-white px-4 py-2.5 text-sm font-bold whitespace-nowrap text-scholarly-navy-dark transition hover:bg-scholarly-navy-muted"
                            >
                                View {firstNameOf(recommended.name)}’s profile
                            </Link>
                        </section>
                    )}
                    <StatStrip>
                        <Stat
                            label="Verified mentors"
                            value={stats.mentors}
                            note="Checked by our team"
                        />
                        <Stat
                            label="Mentor sessions"
                            value={stats.sessions}
                            note="Delivered so far"
                        />
                        <Stat
                            label="Average rating"
                            value={stats.rating}
                            note={
                                <>
                                    From {stats.reviews} learner{' '}
                                    {stats.reviews === 1 ? 'review' : 'reviews'}
                                </>
                            }
                        />
                    </StatStrip>

                    {showFilters && (
                        <div
                            className="fixed inset-0 z-50 flex items-end bg-scholarly-navy/30 p-4 backdrop-blur-sm lg:hidden"
                            onClick={() => setShowFilters(false)}
                        >
                            <div
                                className="w-full"
                                onClick={(event) => event.stopPropagation()}
                            >
                                <MentorFilters {...filterProps} />
                                <button
                                    type="button"
                                    onClick={() => setShowFilters(false)}
                                    className="mt-3 h-11 w-full rounded-xl bg-scholarly-blue text-sm font-bold text-white"
                                >
                                    Show {mentors.total} mentors
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
                        <div className="hidden lg:block">
                            <MentorFilters {...filterProps} />
                        </div>
                        <main>
                            <div className="mb-5 flex items-center justify-between">
                                <div>
                                    <h2 className="text-lg font-bold tracking-[-0.01em]">
                                        Mentors for you
                                    </h2>
                                    <p className="mt-1 text-sm text-scholarly-slate">
                                        <span className="font-bold text-scholarly-navy">
                                            {mentors.total}{' '}
                                            {mentors.total === 1
                                                ? 'mentor'
                                                : 'mentors'}
                                        </span>{' '}
                                        ready to help with your next step.
                                    </p>
                                </div>
                            </div>
                            {mentors.data.length > 0 ? (
                                <>
                                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                                        {mentors.data.map((mentor) => (
                                            <MentorCard
                                                key={mentor.id}
                                                mentor={mentor}
                                            />
                                        ))}
                                    </div>
                                    <Pagination
                                        paginator={mentors}
                                        label="Mentor pages"
                                    />
                                </>
                            ) : (
                                <div className="rounded-2xl border border-dashed border-scholarly-border-strong bg-scholarly-surface px-6 py-16 text-center">
                                    <Star className="mx-auto size-7 fill-scholarly-gold-soft text-scholarly-gold" />
                                    <p className="mt-3 font-display text-2xl">
                                        No mentors found yet.
                                    </p>
                                    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-scholarly-slate">
                                        Try another expertise or location, or
                                        show all available mentors.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={resetFilters}
                                        className="mt-5 rounded-lg bg-scholarly-blue px-4 py-2.5 text-sm font-bold text-white hover:bg-scholarly-blue-dark"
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

Mentors.layout = () => ({
    breadcrumbs: [{ title: 'Mentors', href: '/mentors' }],
});
