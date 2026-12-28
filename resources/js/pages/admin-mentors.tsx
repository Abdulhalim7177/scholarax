import { Head, Link, router } from '@inertiajs/react';
import { Clock3, Search, ShieldCheck, Star, UserCheck } from 'lucide-react';

import { useSearchFilters } from '@/hooks/use-search-filters';
import Pagination from '@/layouts/scholarships/pagination';
import { adminToneClasses } from '@/lib/admin-tones';
import type { AdminMentorRow, AdminMentorsProps } from '@/types/domain';
import PageHeader from '@/components/page-header';
import StatStrip, { Stat } from '@/components/stat-strip';

const statusClasses: Record<string, string> = {
    verified: 'bg-scholarly-teal-soft text-scholarly-teal-dark',
    pending: 'bg-scholarly-gold-soft text-scholarly-gold-dark',
    rejected: 'bg-scholarly-coral-soft text-scholarly-coral-dark',
};

export default function AdminMentors({
    mentors,
    filters,
    statuses,
    stats,
}: AdminMentorsProps) {
    const { query, setQuery, applyFilters } = useSearchFilters(
        '/admin-mentors',
        filters,
    );

    const verify = (mentor: AdminMentorRow) => {
        router.post(
            `/admin-mentors/${mentor.id}/verify`,
            {},
            { preserveScroll: true },
        );
    };

    const reject = (mentor: AdminMentorRow) => {
        router.post(
            `/admin-mentors/${mentor.id}/reject`,
            {},
            { preserveScroll: true },
        );
    };

    const toggleFeature = (mentor: AdminMentorRow) => {
        router.post(
            `/admin-mentors/${mentor.id}/feature`,
            {},
            { preserveScroll: true },
        );
    };

    return (
        <>
            <Head title="Mentors" />
            <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6 lg:p-8">
                <div className="mx-auto max-w-7xl space-y-6">
                    <PageHeader
                        title="Mentors"
                        description="Verify expertise, support quality, and help learners find the right person."
                    >
                        <Link
                            href="/admin-mentors?status=pending"
                            className="inline-flex h-11 items-center gap-2 self-start rounded-xl bg-scholarly-blue px-4 text-sm font-bold whitespace-nowrap text-white hover:bg-scholarly-blue-dark lg:self-auto"
                        >
                            <ShieldCheck className="size-4" /> Verification
                            queue
                        </Link>
                    </PageHeader>
                    <StatStrip>
                        <Stat
                            icon={UserCheck}
                            label="Verified mentors"
                            value={stats.verified.toLocaleString()}
                        />
                        <Stat
                            icon={Clock3}
                            label="Awaiting verification"
                            value={stats.pending.toLocaleString()}
                        />
                        <Stat
                            icon={Star}
                            label="Featured mentors"
                            value={stats.featured.toLocaleString()}
                        />
                        <Stat
                            icon={Star}
                            label="Average mentor rating"
                            value={stats.averageRating}
                        />
                    </StatStrip>
                    <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-5 sm:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-scholarly-border pb-5">
                            <div className="flex max-w-full gap-1 overflow-x-auto rounded-xl bg-scholarly-blue-white p-1">
                                {statuses.map((option) => (
                                    <button
                                        key={option.value || 'all'}
                                        type="button"
                                        onClick={() =>
                                            applyFilters({
                                                status: option.value,
                                            })
                                        }
                                        className={`rounded-lg px-3 py-2 text-xs font-bold whitespace-nowrap ${filters.status === option.value ? 'bg-scholarly-surface text-scholarly-navy shadow-sm' : 'text-scholarly-slate hover:text-scholarly-navy'}`}
                                    >
                                        {option.label}
                                    </button>
                                ))}
                            </div>
                            <label className="relative block w-full sm:w-64">
                                <span className="sr-only">Search mentors</span>
                                <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-scholarly-slate-light" />
                                <input
                                    value={query}
                                    onChange={(event) =>
                                        setQuery(event.target.value)
                                    }
                                    placeholder="Search mentors"
                                    className="h-10 w-full rounded-lg border border-scholarly-border bg-scholarly-blue-white pl-9 text-xs outline-none focus:border-scholarly-blue"
                                />
                            </label>
                        </div>
                        <div className="mt-4 divide-y divide-scholarly-border-soft">
                            {mentors.data.map((mentor) => (
                                <div
                                    key={mentor.id}
                                    className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 py-4 first:pt-0 xl:grid-cols-[auto_minmax(0,1fr)_8rem_9.5rem_auto]"
                                >
                                    <span
                                        className={`flex size-11 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${adminToneClasses[mentor.tone]}`}
                                    >
                                        {mentor.initials}
                                    </span>
                                    <div className="min-w-0">
                                        <p className="flex flex-wrap items-center gap-2 font-bold">
                                            {mentor.name}
                                            {mentor.isFeatured && (
                                                <span className="inline-flex w-fit shrink-0 items-center gap-1 rounded-full bg-scholarly-gold-soft px-2 py-0.5 text-xs font-bold whitespace-nowrap text-scholarly-gold-dark">
                                                    <Star className="size-2.5 fill-current" />
                                                    Featured
                                                </span>
                                            )}
                                        </p>
                                        <p className="mt-1 text-sm text-scholarly-slate">
                                            {mentor.specialty ??
                                                mentor.headline ??
                                                'Mentor profile'}
                                        </p>
                                        {mentor.organization !== null && (
                                            <p className="mt-0.5 text-xs text-scholarly-slate-light">
                                                {mentor.organization}
                                                {mentor.country
                                                    ? ` · ${mentor.country}`
                                                    : ''}
                                            </p>
                                        )}
                                    </div>
                                    <div className="col-start-2 xl:col-start-auto">
                                        <p className="text-xs font-bold">
                                            {mentor.rating === null
                                                ? 'Not rated yet'
                                                : `${mentor.rating} rating`}
                                        </p>
                                        <p className="mt-1 text-xs text-scholarly-slate">
                                            {mentor.learners} active learners
                                        </p>
                                    </div>
                                    <span
                                        className={`col-start-2 w-fit rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap xl:col-start-auto ${statusClasses[mentor.status] ?? 'bg-scholarly-blue-soft text-scholarly-blue'}`}
                                    >
                                        {mentor.statusLabel}
                                    </span>
                                    <div className="col-start-2 flex flex-wrap items-center gap-3 xl:col-start-auto xl:w-56 xl:justify-end">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                toggleFeature(mentor)
                                            }
                                            className="text-xs font-bold text-scholarly-gold-dark hover:text-scholarly-gold"
                                        >
                                            {mentor.isFeatured
                                                ? 'Unfeature'
                                                : 'Feature'}
                                        </button>
                                        {mentor.status !== 'verified' && (
                                            <button
                                                type="button"
                                                onClick={() => verify(mentor)}
                                                className="text-xs font-bold text-scholarly-teal-dark hover:text-scholarly-teal"
                                            >
                                                Verify
                                            </button>
                                        )}
                                        {mentor.status !== 'rejected' && (
                                            <button
                                                type="button"
                                                onClick={() => reject(mentor)}
                                                className="text-xs font-bold text-scholarly-coral-dark hover:text-scholarly-coral"
                                            >
                                                Reject
                                            </button>
                                        )}
                                        <Link
                                            href={`/admin-mentors/${mentor.id}`}
                                            className="inline-flex items-center gap-1 text-xs font-bold text-scholarly-blue"
                                        >
                                            Manage
                                        </Link>
                                    </div>
                                </div>
                            ))}
                            {mentors.data.length === 0 && (
                                <p className="py-14 text-center text-sm text-scholarly-slate">
                                    No mentors match these filters yet.
                                </p>
                            )}
                        </div>
                        <Pagination paginator={mentors} />
                    </section>
                </div>
            </div>
        </>
    );
}

AdminMentors.layout = () => ({
    breadcrumbs: [{ title: 'Mentors', href: '/admin-mentors' }],
});
