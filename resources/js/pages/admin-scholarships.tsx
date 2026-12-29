import { Head, Link, router } from '@inertiajs/react';
import {
    BookOpen,
    CheckCircle2,
    Clock3,
    Plus,
    Search,
    SearchCheck,
} from 'lucide-react';

import { useSearchFilters } from '@/hooks/use-search-filters';
import Pagination from '@/layouts/scholarships/pagination';
import { relativeTime } from '@/lib/format';
import type {
    AdminScholarshipIndexProps,
    AdminScholarship,
} from '@/types/domain';
import PageHeader from '@/components/page-header';
import StatStrip, { Stat } from '@/components/stat-strip';

const statusClasses: Record<string, string> = {
    live: 'bg-scholarly-teal-soft text-scholarly-teal-dark',
    pending: 'bg-scholarly-gold-soft text-scholarly-gold-dark',
    draft: 'bg-scholarly-blue-soft text-scholarly-blue',
    closed: 'bg-scholarly-coral-soft text-scholarly-coral-dark',
    archived: 'bg-scholarly-blue-white text-scholarly-slate',
};

export default function AdminScholarships({
    scholarships,
    filters,
    statuses,
    stats,
}: AdminScholarshipIndexProps) {
    const { query, setQuery, applyFilters } = useSearchFilters(
        '/admin-scholarships',
        filters,
    );

    const approve = (scholarship: AdminScholarship) => {
        router.post(
            `/admin-scholarships/${scholarship.slug}/approve`,
            {},
            { preserveScroll: true },
        );
    };

    const reject = (scholarship: AdminScholarship) => {
        router.post(
            `/admin-scholarships/${scholarship.slug}/reject`,
            {},
            { preserveScroll: true },
        );
    };

    const markChecked = (scholarship: AdminScholarship) => {
        router.post(
            `/admin-scholarships/${scholarship.slug}/check`,
            {},
            { preserveScroll: true },
        );
    };

    const archive = (scholarship: AdminScholarship) => {
        router.post(
            `/admin-scholarships/${scholarship.slug}/archive`,
            {},
            { preserveScroll: true },
        );
    };

    const toggleFeature = (scholarship: AdminScholarship) => {
        router.post(
            `/admin-scholarships/${scholarship.slug}/feature`,
            {},
            { preserveScroll: true },
        );
    };

    const restore = (scholarship: AdminScholarship) => {
        router.post(
            `/admin-scholarships/${scholarship.id}/restore`,
            {},
            { preserveScroll: true },
        );
    };

    return (
        <>
            <Head title="Scholarships" />
            <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6 lg:p-8">
                <div className="mx-auto max-w-7xl space-y-6">
                    <PageHeader
                        title="Scholarships"
                        description="Keep opportunities accurate, current, and worth a learner’s time."
                    >
                        <Link
                            href="/admin-scholarships/create"
                            className="inline-flex h-11 items-center gap-2 self-start rounded-xl bg-scholarly-blue px-4 text-sm font-bold whitespace-nowrap text-white hover:bg-scholarly-blue-dark lg:self-auto"
                        >
                            <Plus className="size-4" /> Add scholarship
                        </Link>
                    </PageHeader>

                    <StatStrip>
                        <Stat
                            icon={BookOpen}
                            label="Live scholarships"
                            value={stats.live}
                        />
                        <Stat
                            icon={CheckCircle2}
                            label="Added this month"
                            value={stats.createdThisMonth}
                        />
                        <Stat
                            icon={Clock3}
                            label="Awaiting review"
                            value={stats.pending}
                        />
                        <Stat
                            icon={SearchCheck}
                            label="Needs checking"
                            value={stats.needsChecking}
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
                                <span className="sr-only">
                                    Search scholarships
                                </span>
                                <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-scholarly-slate-light" />
                                <input
                                    value={query}
                                    onChange={(event) =>
                                        setQuery(event.target.value)
                                    }
                                    placeholder="Search scholarships"
                                    className="h-10 w-full rounded-lg border border-scholarly-border bg-scholarly-blue-white pl-9 text-xs outline-none focus:border-scholarly-blue"
                                />
                            </label>
                        </div>
                        <div className="@container">
                            <table className="stack-table w-full text-left">
                                <thead>
                                    <tr className="border-b border-scholarly-border text-xs font-bold text-scholarly-slate">
                                        <th className="py-4">Scholarship</th>
                                        <th>Region</th>
                                        <th>Status</th>
                                        <th>Deadline</th>
                                        <th>Checked</th>
                                        <th>Updated</th>
                                        <th>
                                            <span className="sr-only">
                                                Actions
                                            </span>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-scholarly-border-soft">
                                    {scholarships.data.map((item) => (
                                        <tr key={item.id} className="text-sm">
                                            <td className="py-4">
                                                <p className="font-bold">
                                                    {item.title}
                                                </p>
                                                <p className="mt-1 text-xs text-scholarly-slate">
                                                    {item.provider}
                                                    {item.isFeatured && (
                                                        <span className="ml-2 w-fit shrink-0 rounded-full bg-scholarly-blue-soft px-2 py-0.5 text-xs font-bold whitespace-nowrap text-scholarly-blue">
                                                            Featured
                                                        </span>
                                                    )}
                                                </p>
                                                {item.checkReasons.length >
                                                    0 && (
                                                    <p className="mt-1.5 max-w-sm text-xs text-scholarly-gold-dark">
                                                        {item.checkReasons.join(
                                                            ' ',
                                                        )}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="text-xs text-scholarly-slate">
                                                {item.country}
                                            </td>
                                            <td>
                                                <span
                                                    className={`w-fit shrink-0 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap ${statusClasses[item.status] ?? 'bg-scholarly-blue-soft text-scholarly-blue'}`}
                                                >
                                                    {item.statusLabel}
                                                </span>
                                            </td>
                                            <td
                                                data-label="Deadline"
                                                className="text-xs font-semibold"
                                            >
                                                {item.deadline ?? 'Rolling'}
                                            </td>
                                            <td
                                                data-label="Checked"
                                                className="text-xs text-scholarly-slate"
                                            >
                                                {item.checkedAt
                                                    ? relativeTime(
                                                          item.checkedAt,
                                                      )
                                                    : 'Never'}
                                            </td>
                                            <td
                                                data-label="Updated"
                                                className="text-xs text-scholarly-slate"
                                            >
                                                {relativeTime(item.updatedAt)}
                                            </td>
                                            <td className="text-right">
                                                <div className="inline-flex flex-wrap items-center justify-end gap-3">
                                                    {item.isTrashed ? (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                restore(item)
                                                            }
                                                            className="text-xs font-bold text-scholarly-teal-dark hover:text-scholarly-teal"
                                                        >
                                                            Restore
                                                        </button>
                                                    ) : (
                                                        <>
                                                            {item.status ===
                                                                'pending' && (
                                                                <>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            approve(
                                                                                item,
                                                                            )
                                                                        }
                                                                        className="text-xs font-bold text-scholarly-teal-dark hover:text-scholarly-teal"
                                                                    >
                                                                        Approve
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            reject(
                                                                                item,
                                                                            )
                                                                        }
                                                                        className="text-xs font-bold text-scholarly-coral-dark hover:text-scholarly-coral"
                                                                    >
                                                                        Reject
                                                                    </button>
                                                                </>
                                                            )}
                                                            {item.checkReasons
                                                                .length > 0 && (
                                                                <>
                                                                    {item.openReports >
                                                                        0 && (
                                                                        <Link
                                                                            href="/admin-moderation"
                                                                            className="text-xs font-bold text-scholarly-blue"
                                                                        >
                                                                            See
                                                                            reports
                                                                        </Link>
                                                                    )}
                                                                    {item.applicationUrl && (
                                                                        <a
                                                                            href={
                                                                                item.applicationUrl
                                                                            }
                                                                            target="_blank"
                                                                            rel="noreferrer"
                                                                            className="text-xs font-bold text-scholarly-blue"
                                                                        >
                                                                            Official
                                                                            page
                                                                        </a>
                                                                    )}
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            markChecked(
                                                                                item,
                                                                            )
                                                                        }
                                                                        className="text-xs font-bold text-scholarly-teal-dark hover:underline"
                                                                    >
                                                                        Mark as
                                                                        checked
                                                                    </button>
                                                                </>
                                                            )}
                                                            {item.status ===
                                                                'live' && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        archive(
                                                                            item,
                                                                        )
                                                                    }
                                                                    className="text-xs font-bold text-scholarly-slate hover:text-scholarly-blue"
                                                                >
                                                                    Archive
                                                                </button>
                                                            )}
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    toggleFeature(
                                                                        item,
                                                                    )
                                                                }
                                                                className="text-xs font-bold text-scholarly-gold-dark hover:text-scholarly-gold"
                                                            >
                                                                {item.isFeatured
                                                                    ? 'Unfeature'
                                                                    : 'Feature'}
                                                            </button>
                                                            <Link
                                                                href={`/admin-scholarships/${item.slug}/edit`}
                                                                className="inline-flex items-center gap-1 text-xs font-bold text-scholarly-blue"
                                                            >
                                                                Edit
                                                            </Link>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {scholarships.data.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan={7}
                                                className="py-14 text-center text-sm text-scholarly-slate"
                                            >
                                                {filters.status === 'recheck' &&
                                                filters.q === ''
                                                    ? 'Every live scholarship has been checked recently.'
                                                    : 'No scholarships match these filters yet.'}
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <Pagination paginator={scholarships} />
                    </section>
                </div>
            </div>
        </>
    );
}

AdminScholarships.layout = () => ({
    breadcrumbs: [{ title: 'Scholarships', href: '/admin-scholarships' }],
});
