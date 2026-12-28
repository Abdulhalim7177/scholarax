import { Head, Link, router } from '@inertiajs/react';
import {
    CheckCircle2,
    ExternalLink,
    Flag,
    Search,
    ShieldCheck,
    XCircle,
} from 'lucide-react';
import { useState } from 'react';

import { useSearchFilters } from '@/hooks/use-search-filters';
import Pagination from '@/layouts/scholarships/pagination';
import { relativeTime } from '@/lib/format';
import type { AdminModerationProps } from '@/types/domain';
import PageHeader from '@/components/page-header';
import StatStrip, { Stat } from '@/components/stat-strip';

const statusClasses: Record<string, string> = {
    open: 'bg-scholarly-coral-soft text-scholarly-coral-dark',
    resolved: 'bg-scholarly-teal-soft text-scholarly-teal-dark',
    dismissed: 'bg-scholarly-blue-white text-scholarly-slate',
};

export default function AdminModeration({
    reports,
    filters,
    statuses,
    actions,
    stats,
}: AdminModerationProps) {
    const { query, setQuery, applyFilters } = useSearchFilters(
        '/admin-moderation',
        filters,
    );
    const [notes, setNotes] = useState<Record<number, string>>({});
    const [actionsByReport, setActionsByReport] = useState<
        Record<number, string>
    >({});

    const resolve = (id: number) => {
        router.post(
            `/admin-moderation/${id}/resolve`,
            {
                resolution_note: notes[id] || null,
                action: actionsByReport[id] || 'none',
            },
            { preserveScroll: true },
        );
    };

    const dismiss = (id: number) => {
        router.post(
            `/admin-moderation/${id}/dismiss`,
            {},
            { preserveScroll: true },
        );
    };

    const reopen = (id: number) => {
        router.post(
            `/admin-moderation/${id}/reopen`,
            {},
            { preserveScroll: true },
        );
    };

    return (
        <>
            <Head title="Moderation" />
            <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6 lg:p-8">
                <div className="mx-auto max-w-7xl space-y-6">
                    <PageHeader
                        title="Moderation"
                        description="Review what the community has reported and keep Scholarly a safe place to learn."
                    />
                    <StatStrip>
                        <Stat
                            icon={Flag}
                            label="Open reports"
                            value={stats.open.toLocaleString()}
                        />
                        <Stat
                            icon={ShieldCheck}
                            label="Resolved this week"
                            value={stats.resolvedThisWeek.toLocaleString()}
                        />
                        <Stat
                            icon={XCircle}
                            label="Dismissed"
                            value={stats.dismissed.toLocaleString()}
                        />
                    </StatStrip>
                    <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-5 sm:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-scholarly-border pb-5">
                            <div className="flex max-w-full gap-1 overflow-x-auto rounded-xl bg-scholarly-blue-white p-1">
                                {statuses.map((option) => (
                                    <button
                                        key={option.value}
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
                                <span className="sr-only">Search reports</span>
                                <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-scholarly-slate-light" />
                                <input
                                    value={query}
                                    onChange={(event) =>
                                        setQuery(event.target.value)
                                    }
                                    placeholder="Search reports"
                                    className="h-10 w-full rounded-lg border border-scholarly-border bg-scholarly-blue-white pl-9 text-xs outline-none focus:border-scholarly-blue"
                                />
                            </label>
                        </div>
                        <div className="mt-4 divide-y divide-scholarly-border-soft">
                            {reports.data.map((report) => (
                                <article
                                    key={report.id}
                                    className="py-5 first:pt-0 last:pb-0"
                                >
                                    <div className="flex flex-col gap-4 lg:flex-row">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="w-fit shrink-0 rounded-full bg-scholarly-blue-soft px-2.5 py-1 text-xs font-bold whitespace-nowrap text-scholarly-blue">
                                                    {report.targetType}
                                                </span>
                                                <span
                                                    className={`w-fit shrink-0 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap ${statusClasses[report.status] ?? 'bg-scholarly-blue-soft text-scholarly-blue'}`}
                                                >
                                                    {report.statusLabel}
                                                </span>
                                                <span className="text-xs text-scholarly-slate">
                                                    {report.reasonLabel} ·{' '}
                                                    {relativeTime(
                                                        report.createdAt,
                                                    )}
                                                </span>
                                            </div>
                                            <p className="mt-3 text-sm font-bold">
                                                {report.targetLabel}
                                            </p>
                                            {report.details !== null && (
                                                <p className="mt-1 text-sm leading-6 text-scholarly-slate">
                                                    “{report.details}”
                                                </p>
                                            )}
                                            <p className="mt-2 text-xs text-scholarly-slate">
                                                Reported by {report.reporter}
                                            </p>
                                            {report.resolutionNote !== null && (
                                                <p className="mt-2 rounded-lg bg-scholarly-blue-white px-3 py-2 text-xs text-scholarly-slate">
                                                    Resolution:&nbsp;
                                                    {report.resolutionNote}
                                                </p>
                                            )}
                                            {report.resolutionActionLabel !==
                                                null && (
                                                <p className="mt-1 text-xs font-bold text-scholarly-slate">
                                                    Action taken:{' '}
                                                    {
                                                        report.resolutionActionLabel
                                                    }
                                                </p>
                                            )}
                                            {report.targetUrl !== null && (
                                                <Link
                                                    href={report.targetUrl}
                                                    className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-scholarly-blue"
                                                >
                                                    View content{' '}
                                                    <ExternalLink className="size-3.5" />
                                                </Link>
                                            )}
                                        </div>
                                        {report.status === 'open' && (
                                            <div className="w-full shrink-0 lg:w-72">
                                                <label className="mb-3 block">
                                                    <span className="mb-2 block text-xs font-bold">
                                                        Content action
                                                    </span>
                                                    <select
                                                        value={
                                                            actionsByReport[
                                                                report.id
                                                            ] ?? 'none'
                                                        }
                                                        onChange={(event) =>
                                                            setActionsByReport(
                                                                (current) => ({
                                                                    ...current,
                                                                    [report.id]:
                                                                        event
                                                                            .target
                                                                            .value,
                                                                }),
                                                            )
                                                        }
                                                        className="h-9 w-full rounded-lg border border-scholarly-border bg-scholarly-blue-white px-3 text-xs font-semibold outline-none focus:border-scholarly-blue"
                                                    >
                                                        {actions.map(
                                                            (option) => (
                                                                <option
                                                                    key={
                                                                        option.value
                                                                    }
                                                                    value={
                                                                        option.value
                                                                    }
                                                                >
                                                                    {
                                                                        option.label
                                                                    }
                                                                </option>
                                                            ),
                                                        )}
                                                    </select>
                                                </label>
                                                <label className="block">
                                                    <span className="mb-2 block text-xs font-bold">
                                                        Resolution note
                                                        (optional)
                                                    </span>
                                                    <textarea
                                                        value={
                                                            notes[report.id] ??
                                                            ''
                                                        }
                                                        onChange={(event) =>
                                                            setNotes(
                                                                (current) => ({
                                                                    ...current,
                                                                    [report.id]:
                                                                        event
                                                                            .target
                                                                            .value,
                                                                }),
                                                            )
                                                        }
                                                        rows={2}
                                                        className="w-full rounded-lg border border-scholarly-border bg-scholarly-blue-white px-3 py-2 text-xs outline-none focus:border-scholarly-blue"
                                                        placeholder="What action was taken?"
                                                    />
                                                </label>
                                                <div className="mt-3 flex gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            resolve(report.id)
                                                        }
                                                        className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-scholarly-blue px-3 text-xs font-bold whitespace-nowrap text-white hover:bg-scholarly-blue-dark"
                                                    >
                                                        <CheckCircle2 className="size-3.5" />
                                                        Resolve
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            dismiss(report.id)
                                                        }
                                                        className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-scholarly-border px-3 text-xs font-bold whitespace-nowrap text-scholarly-slate hover:border-scholarly-blue hover:text-scholarly-blue"
                                                    >
                                                        <XCircle className="size-3.5" />
                                                        Dismiss
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                        {report.status !== 'open' && (
                                            <div className="w-full shrink-0 lg:w-48">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        reopen(report.id)
                                                    }
                                                    className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-scholarly-border px-3 text-xs font-bold whitespace-nowrap text-scholarly-slate hover:border-scholarly-blue hover:text-scholarly-blue"
                                                >
                                                    <Flag className="size-3.5" />
                                                    Reopen report
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </article>
                            ))}
                            {reports.data.length === 0 && (
                                <p className="py-14 text-center text-sm text-scholarly-slate">
                                    Nothing in the moderation queue for these
                                    filters.
                                </p>
                            )}
                        </div>
                        <Pagination paginator={reports} />
                    </section>
                </div>
            </div>
        </>
    );
}

AdminModeration.layout = () => ({
    breadcrumbs: [{ title: 'Moderation', href: '/admin-moderation' }],
});
