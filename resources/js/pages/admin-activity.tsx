import { Head } from '@inertiajs/react';
import { Activity, Search, ShieldCheck, UsersRound } from 'lucide-react';

import { useSearchFilters } from '@/hooks/use-search-filters';
import Pagination from '@/layouts/scholarships/pagination';
import { relativeTime } from '@/lib/format';
import type { AdminActivityProps } from '@/types/domain';
import PageHeader from '@/components/page-header';
import StatStrip, { Stat } from '@/components/stat-strip';

export default function AdminActivity({
    logs,
    filters,
    actions,
    admins,
    stats,
}: AdminActivityProps) {
    const { query, setQuery, applyFilters } = useSearchFilters(
        '/admin-activity',
        filters,
    );

    return (
        <>
            <Head title="Activity log" />
            <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6 lg:p-8">
                <div className="mx-auto max-w-7xl space-y-6">
                    <PageHeader
                        title="Activity log"
                        description="Every administrative action is recorded here so decisions stay traceable."
                    />

                    <StatStrip>
                        <Stat
                            icon={Activity}
                            label="Recorded actions"
                            value={stats.total.toLocaleString()}
                        />
                        <Stat
                            icon={ShieldCheck}
                            label="Today"
                            value={stats.today.toLocaleString()}
                        />
                        <Stat
                            icon={UsersRound}
                            label="Admins active"
                            value={stats.admins.toLocaleString()}
                        />
                    </StatStrip>

                    <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-5 sm:p-6">
                        <div className="flex flex-col gap-3 border-b border-scholarly-border pb-5 md:flex-row md:items-center">
                            <label className="relative block flex-1">
                                <span className="sr-only">Search activity</span>
                                <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-scholarly-slate-light" />
                                <input
                                    value={query}
                                    onChange={(event) =>
                                        setQuery(event.target.value)
                                    }
                                    placeholder="Search descriptions, actions, admins"
                                    className="h-10 w-full rounded-lg border border-scholarly-border bg-scholarly-blue-white pl-9 text-xs outline-none focus:border-scholarly-blue"
                                />
                            </label>
                            <select
                                aria-label="Filter by action"
                                value={filters.action}
                                onChange={(event) =>
                                    applyFilters({
                                        action: event.target.value,
                                    })
                                }
                                className="h-10 rounded-lg border border-scholarly-border bg-scholarly-blue-white px-3 text-xs font-semibold outline-none focus:border-scholarly-blue"
                            >
                                <option value="">All actions</option>
                                {actions.map((option) => (
                                    <option
                                        key={option.value}
                                        value={option.value}
                                    >
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                            <select
                                aria-label="Filter by admin"
                                value={filters.admin}
                                onChange={(event) =>
                                    applyFilters({
                                        admin: event.target.value,
                                    })
                                }
                                className="h-10 rounded-lg border border-scholarly-border bg-scholarly-blue-white px-3 text-xs font-semibold outline-none focus:border-scholarly-blue"
                            >
                                <option value="">All admins</option>
                                {admins.map((option) => (
                                    <option
                                        key={option.value}
                                        value={option.value}
                                    >
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="divide-y divide-scholarly-border-soft">
                            {logs.data.map((log) => (
                                <div
                                    key={log.id}
                                    className="flex flex-col gap-2 py-4 first:pt-4 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
                                >
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="w-fit shrink-0 rounded-full bg-scholarly-blue-soft px-2 py-0.5 text-xs font-bold whitespace-nowrap text-scholarly-blue">
                                                {log.action}
                                            </span>
                                            {log.subjectType !== null && (
                                                <span className="text-xs text-scholarly-slate">
                                                    {log.subjectType}
                                                    {log.subjectId !== null
                                                        ? ` #${log.subjectId}`
                                                        : ''}
                                                </span>
                                            )}
                                        </div>
                                        <p className="mt-1.5 text-sm font-semibold">
                                            {log.description}
                                        </p>
                                    </div>
                                    <div className="text-xs text-scholarly-slate sm:text-right">
                                        <p className="font-bold text-scholarly-navy">
                                            {log.admin}
                                        </p>
                                        <p className="mt-0.5">
                                            {relativeTime(log.createdAt)}
                                        </p>
                                    </div>
                                </div>
                            ))}
                            {logs.data.length === 0 && (
                                <p className="py-14 text-center text-sm text-scholarly-slate">
                                    No recorded actions match these filters.
                                </p>
                            )}
                        </div>
                        <Pagination paginator={logs} />
                    </section>
                </div>
            </div>
        </>
    );
}

AdminActivity.layout = () => ({
    breadcrumbs: [{ title: 'Activity log', href: '/admin-activity' }],
});
