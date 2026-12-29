import { Head, Link } from '@inertiajs/react';
import {
    Activity,
    BookOpen,
    CheckCircle2,
    Clock3,
    FileCheck2,
    Flag,
    UserPlus,
    UsersRound,
    XCircle,
} from 'lucide-react';
import type { ComponentType } from 'react';

import { adminToneClasses } from '@/lib/admin-tones';
import { relativeTime } from '@/lib/format';
import type { AdminDashboardProps } from '@/types/domain';
import PageHeader from '@/components/page-header';
import StatStrip, { Stat } from '@/components/stat-strip';

const moderationIcons: Record<string, ComponentType<{ className?: string }>> = {
    scholarships: BookOpen,
    mentors: UsersRound,
    reports: Flag,
    listings: CheckCircle2,
};

export default function AdminDashboard({
    stats,
    moderation,
    recentUsers,
    checks,
    checkedAt,
}: AdminDashboardProps) {
    const growthLabel = (value: number) =>
        `${value > 0 ? '+' : ''}${value.toFixed(1)}% this month`;

    return (
        <>
            <Head title="Admin dashboard" />
            <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6 lg:p-8">
                <div className="mx-auto max-w-7xl space-y-6">
                    <PageHeader
                        title="Admin overview"
                        description="Keep Scholarly healthy, useful, and safe for every student and mentor who depends on it."
                    >
                        <Link
                            href="/admin-reports"
                            className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-xl border border-scholarly-border bg-scholarly-surface px-4 text-sm font-bold whitespace-nowrap text-scholarly-navy hover:border-scholarly-blue hover:text-scholarly-blue lg:self-auto"
                        >
                            View platform report
                        </Link>
                    </PageHeader>
                    <StatStrip>
                        <Stat
                            icon={UsersRound}
                            label="Total users"
                            value={stats.totalUsers.toLocaleString()}
                            note={growthLabel(stats.usersGrowth)}
                        />
                        <Stat
                            icon={BookOpen}
                            label="Live scholarships"
                            value={stats.liveScholarships.toLocaleString()}
                            note={
                                <>
                                    {stats.scholarshipsThisMonth} added this
                                    month
                                </>
                            }
                        />
                        <Stat
                            icon={FileCheck2}
                            label="Applications tracked"
                            value={stats.applicationsTracked.toLocaleString()}
                            note={
                                <>
                                    {stats.submittedThisWeek} submitted this
                                    week
                                </>
                            }
                        />
                        <Stat
                            icon={Activity}
                            label="Active mentorships"
                            value={stats.activeMentorships.toLocaleString()}
                            note={<>{stats.verifiedMentors} verified mentors</>}
                        />
                    </StatStrip>
                    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(300px,0.65fr)]">
                        <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-5 sm:p-6">
                            <div className="flex items-start justify-between gap-4">
                                <div>
                                    <h2 className="text-lg font-bold tracking-[-0.01em]">
                                        Needs your attention
                                    </h2>
                                    <p className="mt-1 text-sm text-scholarly-slate">
                                        Keep the platform moving with a few
                                        focused checks.
                                    </p>
                                </div>
                                <span className="w-fit shrink-0 rounded-full bg-scholarly-coral-soft px-3 py-1.5 text-xs font-bold whitespace-nowrap text-scholarly-coral-dark">
                                    {moderation.openTasks} open tasks
                                </span>
                            </div>
                            <div className="mt-5 divide-y divide-scholarly-border-soft">
                                {moderation.items.map((item) => {
                                    const Icon =
                                        moderationIcons[item.key] ?? Flag;

                                    return (
                                        <Link
                                            key={item.key}
                                            href={item.href}
                                            className="flex items-center gap-4 py-4 first:pt-0 last:pb-0"
                                        >
                                            <span
                                                className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${adminToneClasses[item.tone]}`}
                                            >
                                                <Icon className="size-5" />
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <span className="block text-sm font-bold">
                                                    {item.label}
                                                </span>
                                                <span className="mt-1 block text-xs text-scholarly-slate">
                                                    {item.note}
                                                </span>
                                            </span>
                                            <span className="text-right">
                                                <span className="block text-xs font-bold text-scholarly-coral-dark">
                                                    {item.count} pending
                                                </span>
                                            </span>
                                        </Link>
                                    );
                                })}
                            </div>
                            <Link
                                href="/admin-moderation"
                                className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-scholarly-blue"
                            >
                                Open moderation center
                            </Link>
                        </section>
                        <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-5 sm:p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h2 className="text-lg font-bold tracking-[-0.01em]">
                                        System status
                                    </h2>
                                    <p className="mt-1 text-sm text-scholarly-slate">
                                        Live platform checks.
                                    </p>
                                </div>
                                <CheckCircle2 className="size-5 text-scholarly-teal" />
                            </div>
                            <div className="mt-5 space-y-4">
                                {checks.map((check) => (
                                    <div
                                        key={check.label}
                                        className="flex items-center justify-between rounded-lg bg-scholarly-blue-white p-3"
                                    >
                                        <span className="text-xs font-semibold">
                                            {check.label}
                                        </span>
                                        <span
                                            className={`inline-flex items-center gap-1.5 text-xs font-bold ${check.ok ? 'text-scholarly-teal-dark' : 'text-scholarly-coral-dark'}`}
                                        >
                                            {check.ok ? (
                                                <CheckCircle2 className="size-3.5" />
                                            ) : (
                                                <XCircle className="size-3.5" />
                                            )}
                                            {check.note}
                                        </span>
                                    </div>
                                ))}
                            </div>
                            <p className="mt-5 flex items-center gap-2 text-xs text-scholarly-slate">
                                <Clock3 className="size-3.5" /> Last checked{' '}
                                {relativeTime(checkedAt)}
                            </p>
                        </section>
                    </div>
                    <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-5 sm:p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-lg font-bold tracking-[-0.01em]">
                                    Recent registrations
                                </h2>
                                <p className="mt-1 text-sm text-scholarly-slate">
                                    The latest people joining Scholarly.
                                </p>
                            </div>
                            <Link
                                href="/admin-users"
                                className="text-sm font-bold text-scholarly-blue"
                            >
                                View all
                            </Link>
                        </div>
                        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
                            {recentUsers.map((user) => (
                                <div
                                    key={user.id}
                                    className="flex items-center gap-3 rounded-xl bg-scholarly-blue-white p-3"
                                >
                                    <span
                                        className={`flex size-10 items-center justify-center rounded-full text-xs font-bold ${adminToneClasses[user.tone]}`}
                                    >
                                        {user.initials}
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-sm font-bold">
                                            {user.name}
                                        </span>
                                        <span className="mt-1 block text-xs text-scholarly-slate">
                                            {user.roleLabel} ·{' '}
                                            {relativeTime(user.joinedAt)}
                                        </span>
                                    </span>
                                    <UserPlus className="size-4 text-scholarly-slate-light" />
                                </div>
                            ))}
                            {recentUsers.length === 0 && (
                                <p className="text-sm text-scholarly-slate">
                                    No registrations yet.
                                </p>
                            )}
                        </div>
                    </section>
                </div>
            </div>
        </>
    );
}

AdminDashboard.layout = () => ({
    breadcrumbs: [{ title: 'Admin overview', href: '/admin-dashboard' }],
});
