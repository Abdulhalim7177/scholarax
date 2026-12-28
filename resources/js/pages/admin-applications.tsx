import { Head, Link } from '@inertiajs/react';
import {
    AlertTriangle,
    CheckCircle2,
    Clock3,
    FileCheck2,
    Search,
} from 'lucide-react';

import { useSearchFilters } from '@/hooks/use-search-filters';
import Pagination from '@/layouts/scholarships/pagination';
import { adminToneClasses } from '@/lib/admin-tones';
import { relativeTime } from '@/lib/format';
import type { AdminApplicationsProps } from '@/types/domain';
import PageHeader from '@/components/page-header';
import StatStrip, { Stat } from '@/components/stat-strip';

export default function AdminApplications({
    applications,
    filters,
    stages,
    stats,
}: AdminApplicationsProps) {
    const { query, setQuery, applyFilters } = useSearchFilters(
        '/admin-applications',
        filters,
    );

    return (
        <>
            <Head title="Applications" />
            <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6 lg:p-8">
                <div className="mx-auto max-w-7xl space-y-6">
                    <PageHeader
                        title="Applications"
                        description="Monitor application flow and surface anything that needs an admin decision."
                    />
                    <StatStrip>
                        <Stat
                            icon={FileCheck2}
                            label="Tracked applications"
                            value={stats.tracked.toLocaleString()}
                        />
                        <Stat
                            icon={Clock3}
                            label="Submitted this week"
                            value={stats.submittedThisWeek.toLocaleString()}
                        />
                        <Stat
                            icon={AlertTriangle}
                            label="Need a closer look"
                            value={stats.needsAttention.toLocaleString()}
                        />
                    </StatStrip>
                    <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-5 sm:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-scholarly-border pb-5">
                            <div className="flex max-w-full gap-1 overflow-x-auto rounded-xl bg-scholarly-blue-white p-1">
                                {stages.map((option) => (
                                    <button
                                        key={option.value || 'all'}
                                        type="button"
                                        onClick={() =>
                                            applyFilters({
                                                stage: option.value,
                                            })
                                        }
                                        className={`rounded-lg px-3 py-2 text-xs font-bold whitespace-nowrap ${filters.stage === option.value ? 'bg-scholarly-surface text-scholarly-navy shadow-sm' : 'text-scholarly-slate hover:text-scholarly-navy'}`}
                                    >
                                        {option.label}
                                    </button>
                                ))}
                            </div>
                            <label className="relative block w-full sm:w-64">
                                <span className="sr-only">
                                    Search applications
                                </span>
                                <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-scholarly-slate-light" />
                                <input
                                    value={query}
                                    onChange={(event) =>
                                        setQuery(event.target.value)
                                    }
                                    placeholder="Search applications"
                                    className="h-10 w-full rounded-lg border border-scholarly-border bg-scholarly-blue-white pl-9 text-xs outline-none focus:border-scholarly-blue"
                                />
                            </label>
                        </div>
                        <div className="@container">
                            <table className="stack-table w-full text-left">
                                <thead>
                                    <tr className="border-b border-scholarly-border text-xs font-bold text-scholarly-slate">
                                        <th className="py-4">Learner</th>
                                        <th>Scholarship</th>
                                        <th>Stage</th>
                                        <th>Updated</th>
                                        <th>Signal</th>
                                        <th>
                                            <span className="sr-only">
                                                Actions
                                            </span>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-scholarly-border-soft">
                                    {applications.data.map((item) => (
                                        <tr key={item.id} className="text-sm">
                                            <td className="py-4">
                                                <div className="flex items-center gap-3">
                                                    <span
                                                        className={`flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${adminToneClasses[item.tone]}`}
                                                    >
                                                        {item.initials}
                                                    </span>
                                                    <span>
                                                        <span className="block font-bold">
                                                            {item.learner}
                                                        </span>
                                                        <span className="mt-1 block text-xs text-scholarly-slate">
                                                            {item.learnerEmail}
                                                        </span>
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="text-xs text-scholarly-slate">
                                                {item.scholarship}
                                                <span className="mt-1 block text-xs text-scholarly-slate-light">
                                                    {item.progress}% complete
                                                </span>
                                            </td>
                                            <td>
                                                <span className="w-fit shrink-0 rounded-full bg-scholarly-blue-soft px-2.5 py-1 text-xs font-bold whitespace-nowrap text-scholarly-blue">
                                                    {item.stageLabel}
                                                </span>
                                            </td>
                                            <td
                                                data-label="Updated"
                                                className="text-xs text-scholarly-slate"
                                            >
                                                {relativeTime(item.submittedAt)}
                                            </td>
                                            <td>
                                                <span
                                                    className={`inline-flex items-center gap-1.5 text-xs font-bold ${item.risk === 'normal' ? 'text-scholarly-teal-dark' : 'text-scholarly-coral-dark'}`}
                                                >
                                                    {item.risk === 'normal' ? (
                                                        <CheckCircle2 className="size-3.5" />
                                                    ) : (
                                                        <AlertTriangle className="size-3.5" />
                                                    )}
                                                    {item.risk === 'normal'
                                                        ? 'Normal'
                                                        : 'Needs check'}
                                                </span>
                                            </td>
                                            <td className="text-right">
                                                <Link
                                                    href={`/admin-applications/${item.id}`}
                                                    className="inline-flex items-center gap-1 text-xs font-bold text-scholarly-blue"
                                                >
                                                    Inspect
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                    {applications.data.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan={6}
                                                className="py-14 text-center text-sm text-scholarly-slate"
                                            >
                                                No applications match these
                                                filters yet.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <Pagination paginator={applications} />
                    </section>
                </div>
            </div>
        </>
    );
}

AdminApplications.layout = () => ({
    breadcrumbs: [{ title: 'Applications', href: '/admin-applications' }],
});
