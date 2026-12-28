import { Head, Link } from '@inertiajs/react';
import { Search, ShieldCheck, UserPlus, UsersRound } from 'lucide-react';

import { useSearchFilters } from '@/hooks/use-search-filters';
import Pagination from '@/layouts/scholarships/pagination';
import { adminToneClasses } from '@/lib/admin-tones';
import { relativeTime } from '@/lib/format';
import type { AdminUsersProps } from '@/types/domain';
import PageHeader from '@/components/page-header';
import StatStrip, { Stat } from '@/components/stat-strip';

const statusClasses: Record<string, string> = {
    active: 'text-scholarly-teal-dark',
    pending: 'text-scholarly-gold-dark',
    suspended: 'text-scholarly-coral-dark',
};

export default function AdminUsers({
    users,
    filters,
    roles,
    statuses,
    stats,
}: AdminUsersProps) {
    const { query, setQuery, applyFilters } = useSearchFilters(
        '/admin-users',
        filters,
    );

    return (
        <>
            <Head title="Users" />
            <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6 lg:p-8">
                <div className="mx-auto max-w-7xl space-y-6">
                    <PageHeader
                        title="Users"
                        description="Manage the people who make Scholarly useful, safe, and welcoming."
                    >
                        <Link
                            href="/admin-mentors?status=pending"
                            className="inline-flex h-11 items-center gap-2 self-start rounded-xl border border-scholarly-border bg-scholarly-surface px-4 text-sm font-bold whitespace-nowrap text-scholarly-navy hover:border-scholarly-blue hover:text-scholarly-blue lg:self-auto"
                        >
                            <ShieldCheck className="size-4" /> Verification
                            queue
                        </Link>
                    </PageHeader>
                    <StatStrip>
                        <Stat
                            icon={UsersRound}
                            label="Total users"
                            value={stats.total.toLocaleString()}
                        />
                        <Stat
                            icon={ShieldCheck}
                            label="Verified mentors"
                            value={stats.verifiedMentors.toLocaleString()}
                        />
                        <Stat
                            icon={UserPlus}
                            label="New this week"
                            value={stats.newThisWeek.toLocaleString()}
                        />
                        <Stat
                            icon={UsersRound}
                            label="Suspended accounts"
                            value={stats.suspended.toLocaleString()}
                        />
                    </StatStrip>
                    <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-5 sm:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-scholarly-border pb-5">
                            <div className="flex max-w-full gap-1 overflow-x-auto rounded-xl bg-scholarly-blue-white p-1">
                                {roles.map((option) => (
                                    <button
                                        key={option.value || 'all'}
                                        type="button"
                                        onClick={() =>
                                            applyFilters({
                                                role: option.value,
                                            })
                                        }
                                        className={`rounded-lg px-3 py-2 text-xs font-bold whitespace-nowrap ${filters.role === option.value ? 'bg-scholarly-surface text-scholarly-navy shadow-sm' : 'text-scholarly-slate hover:text-scholarly-navy'}`}
                                    >
                                        {option.label}
                                    </button>
                                ))}
                            </div>
                            <label className="relative block w-full sm:w-64">
                                <span className="sr-only">Search users</span>
                                <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-scholarly-slate-light" />
                                <input
                                    value={query}
                                    onChange={(event) =>
                                        setQuery(event.target.value)
                                    }
                                    placeholder="Search users"
                                    className="h-10 w-full rounded-lg border border-scholarly-border bg-scholarly-blue-white pl-9 text-xs outline-none focus:border-scholarly-blue"
                                />
                            </label>
                            <select
                                aria-label="Filter by status"
                                value={filters.status}
                                onChange={(event) =>
                                    applyFilters({ status: event.target.value })
                                }
                                className="h-10 rounded-lg border border-scholarly-border bg-scholarly-blue-white px-3 text-xs font-semibold outline-none focus:border-scholarly-blue"
                            >
                                {statuses.map((option) => (
                                    <option
                                        key={option.value || 'all'}
                                        value={option.value}
                                    >
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="@container">
                            <table className="stack-table w-full text-left">
                                <thead>
                                    <tr className="border-b border-scholarly-border text-xs font-bold text-scholarly-slate">
                                        <th className="py-4">User</th>
                                        <th>Role</th>
                                        <th>Status</th>
                                        <th>Joined</th>
                                        <th>
                                            <span className="sr-only">
                                                Actions
                                            </span>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-scholarly-border-soft">
                                    {users.data.map((user) => (
                                        <tr key={user.id} className="text-sm">
                                            <td className="py-4">
                                                <div className="flex items-center gap-3">
                                                    <span
                                                        className={`flex size-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${adminToneClasses[user.tone]}`}
                                                    >
                                                        {user.initials}
                                                    </span>
                                                    <span>
                                                        <Link
                                                            href={`/admin-users/${user.id}`}
                                                            className="block font-bold hover:text-scholarly-blue"
                                                        >
                                                            {user.name}
                                                        </Link>
                                                        <span className="mt-1 block text-xs text-scholarly-slate">
                                                            {user.email}
                                                        </span>
                                                    </span>
                                                </div>
                                            </td>
                                            <td>
                                                <span className="w-fit shrink-0 rounded-full bg-scholarly-blue-soft px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-scholarly-blue">
                                                    {user.roleLabel}
                                                </span>
                                            </td>
                                            <td>
                                                <span
                                                    className={`text-xs font-bold ${statusClasses[user.status] ?? 'text-scholarly-slate'}`}
                                                >
                                                    {user.statusLabel}
                                                </span>
                                            </td>
                                            <td
                                                data-label="Joined"
                                                className="text-xs text-scholarly-slate"
                                            >
                                                {relativeTime(user.joinedAt)}
                                            </td>
                                            <td className="text-right">
                                                <div className="inline-flex items-center gap-3">
                                                    {user.mentorProfileId !==
                                                        null && (
                                                        <Link
                                                            href={`/admin-mentors?q=${encodeURIComponent(user.name)}`}
                                                            className="inline-flex items-center gap-1 text-xs font-bold text-scholarly-slate hover:text-scholarly-blue"
                                                        >
                                                            Mentor profile
                                                        </Link>
                                                    )}
                                                    <Link
                                                        href={`/admin-users/${user.id}`}
                                                        className="inline-flex items-center gap-1 text-xs font-bold text-scholarly-blue"
                                                    >
                                                        Manage
                                                    </Link>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {users.data.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan={5}
                                                className="py-14 text-center text-sm text-scholarly-slate"
                                            >
                                                No users match these filters
                                                yet.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <Pagination paginator={users} />
                    </section>
                </div>
            </div>
        </>
    );
}

AdminUsers.layout = () => ({
    breadcrumbs: [{ title: 'Users', href: '/admin-users' }],
});
