import { Head, router } from '@inertiajs/react';
import {
    ArrowDownRight,
    ArrowUpRight,
    BarChart3,
    Download,
    Globe2,
    GraduationCap,
    HeartHandshake,
    Loader2,
    RefreshCw,
    Trash2,
    UsersRound,
} from 'lucide-react';

import { confirmAction } from '@/components/confirm-dialog';
import { relativeTime } from '@/lib/format';
import type { AdminReportProps } from '@/types/domain';
import PageHeader from '@/components/page-header';
import StatStrip, { Stat } from '@/components/stat-strip';
import BarChart from '@/components/bar-chart';

const destinationColours = [
    'bg-scholarly-blue',
    'bg-scholarly-teal',
    'bg-scholarly-gold',
    'bg-scholarly-coral',
];

function ChangeBadge({
    change,
    suffix = '%',
}: {
    change: number;
    suffix?: string;
}) {
    if (change === 0) {
        return (
            <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-scholarly-slate">
                No change
            </span>
        );
    }

    const positive = change > 0;

    return (
        <span
            className={`mt-2 inline-flex items-center gap-1 text-xs font-bold ${positive ? 'text-scholarly-teal-dark' : 'text-scholarly-coral-dark'}`}
        >
            {positive ? (
                <ArrowUpRight className="size-3.5" />
            ) : (
                <ArrowDownRight className="size-3.5" />
            )}
            {positive ? '+' : ''}
            {Math.abs(change).toFixed(1)}
            {suffix}
        </span>
    );
}

export default function AdminReports({
    stats,
    series,
    destinations,
    exports,
    generatedAt,
}: AdminReportProps) {
    const requestExport = () => {
        router.post('/admin-reports/export', {}, { preserveScroll: true });
    };

    const retryExport = (id: number) => {
        router.post(
            `/admin-reports/exports/${id}/retry`,
            {},
            { preserveScroll: true },
        );
    };

    const deleteExport = async (id: number) => {
        if (!(await confirmAction({ title: `Delete export #${id}?` }))) {
            return;
        }

        router.delete(`/admin-reports/exports/${id}`, {
            preserveScroll: true,
        });
    };

    return (
        <>
            <Head title="Reports and insights" />
            <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6 lg:p-8">
                <div className="mx-auto max-w-7xl space-y-6">
                    <PageHeader
                        title="Reports & insights"
                        description="A clear view of growth, engagement, and the outcomes Scholarly is creating."
                    >
                        <button
                            type="button"
                            onClick={requestExport}
                            className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-xl border border-scholarly-border bg-scholarly-surface px-4 text-sm font-bold whitespace-nowrap hover:border-scholarly-blue hover:text-scholarly-blue sm:self-auto"
                        >
                            <Download className="size-4" /> Export report
                        </button>
                    </PageHeader>
                    <StatStrip>
                        <Stat
                            icon={UsersRound}
                            label="Monthly active users"
                            value={stats.activeUsers.value.toLocaleString()}
                            note={
                                <ChangeBadge
                                    change={stats.activeUsers.change}
                                />
                            }
                        />
                        <Stat
                            icon={GraduationCap}
                            label="Application completion"
                            value={<>{stats.completion.value}%</>}
                            note={
                                <ChangeBadge
                                    change={stats.completion.change}
                                    suffix=" pts"
                                />
                            }
                        />
                        <Stat
                            icon={HeartHandshake}
                            label="Mentor match success"
                            value={<>{stats.matchRate.value}%</>}
                            note={
                                <ChangeBadge
                                    change={stats.matchRate.change}
                                    suffix=" pts"
                                />
                            }
                        />
                        <Stat
                            icon={BarChart3}
                            label="Platform satisfaction"
                            value={<>{stats.satisfaction.value}%</>}
                            note={
                                <>From {stats.satisfaction.responses} reviews</>
                            }
                        />
                    </StatStrip>
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.6fr)]">
                        <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-6">
                            <div className="flex items-start justify-between gap-4">
                                <div>
                                    <h2 className="text-lg font-bold tracking-[-0.01em]">
                                        Platform growth
                                    </h2>
                                    <p className="mt-1 text-sm text-scholarly-slate">
                                        New users and applications, last six
                                        months.
                                    </p>
                                </div>
                                <span className="shrink-0 text-xs whitespace-nowrap text-scholarly-slate">
                                    Generated {relativeTime(generatedAt)}
                                </span>
                            </div>
                            <div className="mt-6">
                                <BarChart
                                    title="New users and applications, last six months"
                                    categories={series.map(
                                        (point) => point.label,
                                    )}
                                    series={[
                                        {
                                            label: 'New users',
                                            color: 'bg-scholarly-blue',
                                            values: series.map(
                                                (point) => point.users,
                                            ),
                                        },
                                        {
                                            label: 'Applications',
                                            color: 'bg-scholarly-gold',
                                            values: series.map(
                                                (point) => point.applications,
                                            ),
                                        },
                                    ]}
                                />
                            </div>
                        </section>
                        <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-6">
                            <div className="flex items-start justify-between gap-4">
                                <div>
                                    <h2 className="text-lg font-bold tracking-[-0.01em]">
                                        Top destinations
                                    </h2>
                                    <p className="mt-1 text-sm text-scholarly-slate">
                                        Where learners are applying.
                                    </p>
                                </div>
                                <Globe2 className="size-5 text-scholarly-blue" />
                            </div>
                            <div className="mt-6 space-y-5">
                                {destinations.map((destination, index) => (
                                    <div key={destination.country}>
                                        <div className="flex justify-between text-xs font-semibold">
                                            <span>{destination.country}</span>
                                            <span>{destination.percent}%</span>
                                        </div>
                                        <div className="mt-2 h-2 rounded-full bg-scholarly-blue-white">
                                            <div
                                                className={`h-full rounded-full ${destinationColours[index % destinationColours.length]}`}
                                                style={{
                                                    width: `${destination.percent}%`,
                                                }}
                                            />
                                        </div>
                                        <p className="mt-1 text-xs text-scholarly-slate">
                                            {destination.count} applications
                                        </p>
                                    </div>
                                ))}
                                {destinations.length === 0 && (
                                    <p className="text-sm text-scholarly-slate">
                                        Destinations appear once learners start
                                        applications.
                                    </p>
                                )}
                            </div>
                        </section>
                    </div>
                    <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-6">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <h2 className="text-lg font-bold tracking-[-0.01em]">
                                    Recent exports
                                </h2>
                                <p className="mt-1 text-sm text-scholarly-slate">
                                    Download a snapshot of the platform
                                    aggregates.
                                </p>
                            </div>
                        </div>
                        <div className="mt-5 divide-y divide-scholarly-border-soft">
                            {exports.map((item) => (
                                <div
                                    key={item.id}
                                    className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div className="flex items-center gap-3">
                                        <span className="flex size-10 items-center justify-center rounded-xl bg-scholarly-blue-soft text-scholarly-blue">
                                            {item.status === 'completed' ? (
                                                <Download className="size-4" />
                                            ) : item.status === 'failed' ? (
                                                <ArrowDownRight className="size-4" />
                                            ) : (
                                                <Loader2 className="size-4 animate-spin" />
                                            )}
                                        </span>
                                        <div>
                                            <p className="text-sm font-bold">
                                                Platform report #{item.id}
                                            </p>
                                            <p className="mt-1 text-xs text-scholarly-slate">
                                                Requested{' '}
                                                {relativeTime(item.requestedAt)}
                                                {item.rows > 0
                                                    ? ` · ${item.rows} rows`
                                                    : ''}
                                            </p>
                                            {item.error !== null && (
                                                <p className="mt-1 text-xs text-scholarly-coral-dark">
                                                    {item.error}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className="text-xs font-bold text-scholarly-slate">
                                            {item.statusLabel}
                                        </span>
                                        {item.downloadUrl !== null ? (
                                            <a
                                                href={item.downloadUrl}
                                                className="inline-flex h-9 items-center gap-2 rounded-lg bg-scholarly-blue px-3 text-xs font-bold whitespace-nowrap text-white hover:bg-scholarly-blue-dark"
                                            >
                                                <Download className="size-3.5" />
                                                Download
                                            </a>
                                        ) : null}
                                        {(item.status === 'failed' ||
                                            item.status === 'completed') && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    retryExport(item.id)
                                                }
                                                className="inline-flex h-9 items-center gap-2 rounded-lg border border-scholarly-border px-3 text-xs font-bold whitespace-nowrap text-scholarly-slate hover:border-scholarly-blue hover:text-scholarly-blue"
                                            >
                                                <RefreshCw className="size-3.5" />
                                                Retry
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() =>
                                                deleteExport(item.id)
                                            }
                                            className="inline-flex size-9 items-center justify-center rounded-lg border border-scholarly-border text-scholarly-slate hover:border-scholarly-coral hover:text-scholarly-coral-dark"
                                            aria-label={`Delete export ${item.id}`}
                                        >
                                            <Trash2 className="size-3.5" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                            {exports.length === 0 && (
                                <p className="py-8 text-center text-sm text-scholarly-slate">
                                    No exports yet. Generate one with the export
                                    button above.
                                </p>
                            )}
                        </div>
                    </section>
                </div>
            </div>
        </>
    );
}

AdminReports.layout = () => ({
    breadcrumbs: [{ title: 'Reports & insights', href: '/admin-reports' }],
});
