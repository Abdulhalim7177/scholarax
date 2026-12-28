import { Head, Link, router } from '@inertiajs/react';
import {
    Activity,
    ArrowLeft,
    BookOpen,
    CheckCircle2,
    MailCheck,
    ShieldCheck,
    Trash2,
    UserRound,
    UsersRound,
} from 'lucide-react';
import { useState } from 'react';

import { confirmAction } from '@/components/confirm-dialog';
import { adminToneClasses } from '@/lib/admin-tones';
import { relativeTime } from '@/lib/format';
import type { AdminUserDetailProps } from '@/types/domain';
import StatStrip, { Stat } from '@/components/stat-strip';

const statusClasses: Record<string, string> = {
    active: 'bg-scholarly-teal-soft text-scholarly-teal-dark',
    pending: 'bg-scholarly-gold-soft text-scholarly-gold-dark',
    suspended: 'bg-scholarly-coral-soft text-scholarly-coral-dark',
};

export default function AdminUserDetail({
    user,
    applications,
    mentorships,
    activity,
    audit,
    roles,
    isSelf,
}: AdminUserDetailProps) {
    const [role, setRole] = useState(user.role);
    const [status, setStatus] = useState(user.accountStatus);
    const [reason, setReason] = useState(user.suspensionReason ?? '');

    const saveRole = () => {
        router.patch(
            `/admin-users/${user.id}/role`,
            { role },
            { preserveScroll: true },
        );
    };

    const saveStatus = () => {
        router.patch(
            `/admin-users/${user.id}/status`,
            {
                status,
                suspension_reason: status === 'suspended' ? reason : null,
            },
            { preserveScroll: true },
        );
    };

    const verifyEmail = () => {
        router.post(
            `/admin-users/${user.id}/verify-email`,
            {},
            { preserveScroll: true },
        );
    };

    const destroy = async () => {
        if (
            !(await confirmAction({
                title: `Delete ${user.name}?`,
                description: `This permanently removes the account.`,
            }))
        ) {
            return;
        }

        router.delete(`/admin-users/${user.id}`);
    };

    return (
        <>
            <Head title={user.name} />
            <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6 lg:p-8">
                <div className="mx-auto max-w-7xl space-y-6">
                    <Link
                        href="/admin-users"
                        className="inline-flex items-center gap-2 text-sm font-bold text-scholarly-slate hover:text-scholarly-blue"
                    >
                        <ArrowLeft className="size-4" /> Back to users
                    </Link>
                    <header className="flex flex-col gap-5 border-b border-scholarly-border pb-6 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex items-center gap-4">
                            <span
                                className={`flex size-16 shrink-0 items-center justify-center rounded-2xl text-lg font-bold ${adminToneClasses[user.tone]}`}
                            >
                                {user.initials}
                            </span>
                            <div>
                                <h1 className="font-display text-3xl tracking-[-0.03em] sm:text-4xl">
                                    {user.name}
                                </h1>
                                <p className="mt-1 text-sm text-scholarly-slate">
                                    {user.email}
                                </p>
                                <div className="mt-3 flex flex-wrap items-center gap-2">
                                    <span className="w-fit shrink-0 rounded-full bg-scholarly-blue-soft px-2.5 py-1 text-xs font-bold whitespace-nowrap text-scholarly-blue">
                                        {user.roleLabel}
                                    </span>
                                    <span
                                        className={`w-fit shrink-0 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap ${statusClasses[user.status] ?? 'bg-scholarly-blue-soft text-scholarly-blue'}`}
                                    >
                                        {user.statusLabel}
                                    </span>
                                    <span className="text-xs text-scholarly-slate">
                                        Joined {relativeTime(user.joinedAt)}
                                    </span>
                                </div>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {user.emailVerifiedAt === null && (
                                <button
                                    type="button"
                                    onClick={verifyEmail}
                                    className="inline-flex h-10 items-center gap-2 rounded-xl border border-scholarly-border bg-scholarly-surface px-4 text-xs font-bold whitespace-nowrap hover:border-scholarly-teal hover:text-scholarly-teal-dark"
                                >
                                    <MailCheck className="size-4" /> Verify
                                    email
                                </button>
                            )}
                            {!isSelf && (
                                <button
                                    type="button"
                                    onClick={destroy}
                                    className="inline-flex h-10 items-center gap-2 rounded-xl border border-scholarly-coral/40 bg-scholarly-surface px-4 text-xs font-bold whitespace-nowrap text-scholarly-coral-dark hover:border-scholarly-coral"
                                >
                                    <Trash2 className="size-4" /> Delete account
                                </button>
                            )}
                        </div>
                    </header>

                    <StatStrip>
                        {[
                            {
                                icon: BookOpen,
                                label: 'Applications',
                                value: user.stats.applications,
                            },
                            {
                                icon: UsersRound,
                                label: 'Mentorships',
                                value: user.stats.mentorships,
                            },
                            {
                                icon: CheckCircle2,
                                label: 'Saved scholarships',
                                value: user.stats.savedScholarships,
                            },
                            {
                                icon: Activity,
                                label: 'Activity events',
                                value: user.stats.activity,
                            },
                        ].map((card) => (
                            <Stat
                                key={card.label}
                                icon={card.icon}
                                label={card.label}
                                value={card.value.toLocaleString()}
                            />
                        ))}
                    </StatStrip>

                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
                        <div className="space-y-6">
                            <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-6">
                                <h2 className="text-lg font-bold">
                                    Account details
                                </h2>
                                <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <Detail
                                        label="Email verified"
                                        value={
                                            user.emailVerifiedAt === null
                                                ? 'Not verified'
                                                : relativeTime(
                                                      user.emailVerifiedAt,
                                                  )
                                        }
                                    />
                                    <Detail
                                        label="Two-factor"
                                        value={
                                            user.twoFactorEnabled
                                                ? 'Enabled'
                                                : 'Not enabled'
                                        }
                                    />
                                    <Detail
                                        label="Account status"
                                        value={user.accountStatusLabel}
                                    />
                                    <Detail
                                        label="Suspended at"
                                        value={
                                            user.suspendedAt === null
                                                ? '—'
                                                : relativeTime(user.suspendedAt)
                                        }
                                    />
                                </dl>
                                {user.suspensionReason !== null && (
                                    <p className="mt-4 rounded-lg bg-scholarly-coral-soft px-3 py-2 text-xs text-scholarly-coral-dark">
                                        Suspension reason:{' '}
                                        {user.suspensionReason}
                                    </p>
                                )}
                            </section>

                            {user.mentorProfile !== null && (
                                <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-6">
                                    <div className="flex items-center justify-between">
                                        <h2 className="text-lg font-bold">
                                            Mentor profile
                                        </h2>
                                        <Link
                                            href={`/admin-mentors/${user.mentorProfile.id}`}
                                            className="text-xs font-bold text-scholarly-blue"
                                        >
                                            Open mentor workspace
                                        </Link>
                                    </div>
                                    <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <Detail
                                            label="Headline"
                                            value={
                                                user.mentorProfile.headline ??
                                                '—'
                                            }
                                        />
                                        <Detail
                                            label="Organization"
                                            value={
                                                user.mentorProfile
                                                    .organization ?? '—'
                                            }
                                        />
                                        <Detail
                                            label="Country"
                                            value={
                                                user.mentorProfile.country ??
                                                '—'
                                            }
                                        />
                                        <Detail
                                            label="Verification"
                                            value={
                                                user.mentorProfile
                                                    .verificationLabel
                                            }
                                        />
                                        <Detail
                                            label="Rating"
                                            value={`${user.mentorProfile.rating} / 5`}
                                        />
                                        <Detail
                                            label="Active learners"
                                            value={String(
                                                user.mentorProfile.learners,
                                            )}
                                        />
                                    </dl>
                                </section>
                            )}

                            <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-6">
                                <h2 className="text-lg font-bold">
                                    Recent applications
                                </h2>
                                <div className="mt-4 divide-y divide-scholarly-border-soft">
                                    {applications.map((application) => (
                                        <div
                                            key={application.id}
                                            className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                                        >
                                            <div>
                                                <Link
                                                    href={`/admin-applications/${application.id}`}
                                                    className="text-sm font-bold hover:text-scholarly-blue"
                                                >
                                                    {application.scholarship}
                                                </Link>
                                                <p className="mt-1 text-xs text-scholarly-slate">
                                                    {application.statusLabel} ·{' '}
                                                    {application.progress}%
                                                    complete
                                                </p>
                                            </div>
                                            <span className="shrink-0 text-xs whitespace-nowrap text-scholarly-slate">
                                                {relativeTime(
                                                    application.updatedAt,
                                                )}
                                            </span>
                                        </div>
                                    ))}
                                    {applications.length === 0 && (
                                        <p className="py-6 text-sm text-scholarly-slate">
                                            No applications yet.
                                        </p>
                                    )}
                                </div>
                            </section>

                            <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-6">
                                <h2 className="text-lg font-bold">
                                    Mentorship history
                                </h2>
                                <div className="mt-4 divide-y divide-scholarly-border-soft">
                                    {mentorships.map((mentorship) => (
                                        <div
                                            key={mentorship.id}
                                            className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                                        >
                                            <div>
                                                <p className="text-sm font-bold">
                                                    {mentorship.mentor}
                                                </p>
                                                <p className="mt-1 text-xs text-scholarly-slate">
                                                    {mentorship.statusLabel}
                                                </p>
                                            </div>
                                            <span className="shrink-0 text-xs whitespace-nowrap text-scholarly-slate">
                                                {relativeTime(
                                                    mentorship.startedAt,
                                                )}
                                            </span>
                                        </div>
                                    ))}
                                    {mentorships.length === 0 && (
                                        <p className="py-6 text-sm text-scholarly-slate">
                                            No mentorships yet.
                                        </p>
                                    )}
                                </div>
                            </section>
                        </div>

                        <div className="space-y-6">
                            <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-6">
                                <h2 className="flex items-center gap-2 text-lg font-bold">
                                    <ShieldCheck className="size-4 text-scholarly-blue" />
                                    Manage access
                                </h2>
                                {isSelf ? (
                                    <p className="mt-4 text-sm text-scholarly-slate">
                                        You cannot change your own role or
                                        status.
                                    </p>
                                ) : (
                                    <div className="mt-4 space-y-5">
                                        <div>
                                            <label
                                                htmlFor="user-role"
                                                className="mb-2 block text-xs font-bold"
                                            >
                                                Role
                                            </label>
                                            <div className="flex gap-2">
                                                <select
                                                    id="user-role"
                                                    value={role}
                                                    onChange={(event) =>
                                                        setRole(
                                                            event.target.value,
                                                        )
                                                    }
                                                    className="h-10 flex-1 rounded-lg border border-scholarly-border bg-scholarly-blue-white px-3 text-xs font-semibold outline-none focus:border-scholarly-blue"
                                                >
                                                    {roles.map((option) => (
                                                        <option
                                                            key={option.value}
                                                            value={option.value}
                                                        >
                                                            {option.label}
                                                        </option>
                                                    ))}
                                                </select>
                                                <button
                                                    type="button"
                                                    onClick={saveRole}
                                                    disabled={
                                                        role === user.role
                                                    }
                                                    className="h-10 rounded-lg bg-scholarly-blue px-3 text-xs font-bold text-white hover:bg-scholarly-blue-dark disabled:opacity-40"
                                                >
                                                    Save
                                                </button>
                                            </div>
                                        </div>
                                        <div>
                                            <label
                                                htmlFor="user-status"
                                                className="mb-2 block text-xs font-bold"
                                            >
                                                Account status
                                            </label>
                                            <select
                                                id="user-status"
                                                value={status}
                                                onChange={(event) =>
                                                    setStatus(
                                                        event.target.value,
                                                    )
                                                }
                                                className="h-10 w-full rounded-lg border border-scholarly-border bg-scholarly-blue-white px-3 text-xs font-semibold outline-none focus:border-scholarly-blue"
                                            >
                                                <option value="active">
                                                    Active
                                                </option>
                                                <option value="suspended">
                                                    Suspended
                                                </option>
                                            </select>
                                            {status === 'suspended' && (
                                                <textarea
                                                    aria-label="Reason for suspension"
                                                    value={reason}
                                                    onChange={(event) =>
                                                        setReason(
                                                            event.target.value,
                                                        )
                                                    }
                                                    rows={3}
                                                    placeholder="Why is this account being suspended?"
                                                    className="mt-2 w-full rounded-lg border border-scholarly-border bg-scholarly-blue-white px-3 py-2 text-xs outline-none focus:border-scholarly-blue"
                                                />
                                            )}
                                            <button
                                                type="button"
                                                onClick={saveStatus}
                                                disabled={
                                                    status ===
                                                        user.accountStatus &&
                                                    (status !== 'suspended' ||
                                                        reason ===
                                                            (user.suspensionReason ??
                                                                ''))
                                                }
                                                className="mt-2 h-10 w-full rounded-lg bg-scholarly-blue px-3 text-xs font-bold text-white hover:bg-scholarly-blue-dark disabled:opacity-40"
                                            >
                                                Update status
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </section>

                            <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-6">
                                <h2 className="text-lg font-bold">
                                    Recent activity
                                </h2>
                                <div className="mt-4 space-y-4">
                                    {activity.map((event) => (
                                        <div
                                            key={event.id}
                                            className="flex gap-3"
                                        >
                                            <span className="mt-1 flex size-7 shrink-0 items-center justify-center rounded-full bg-scholarly-blue-soft text-scholarly-blue">
                                                <Activity className="size-3.5" />
                                            </span>
                                            <div>
                                                <p className="text-sm font-bold">
                                                    {event.title}
                                                </p>
                                                {event.body !== null && (
                                                    <p className="mt-0.5 text-xs text-scholarly-slate">
                                                        {event.body}
                                                    </p>
                                                )}
                                                <p className="mt-1 text-xs text-scholarly-slate-light">
                                                    {relativeTime(
                                                        event.createdAt,
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                    {activity.length === 0 && (
                                        <p className="text-sm text-scholarly-slate">
                                            No activity recorded yet.
                                        </p>
                                    )}
                                </div>
                            </section>

                            <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-6">
                                <h2 className="flex items-center gap-2 text-lg font-bold">
                                    <UserRound className="size-4 text-scholarly-slate" />
                                    Admin audit
                                </h2>
                                <div className="mt-4 space-y-3">
                                    {audit.map((log) => (
                                        <div key={log.id}>
                                            <p className="text-xs font-semibold">
                                                {log.description}
                                            </p>
                                            <p className="mt-0.5 text-xs text-scholarly-slate">
                                                {log.admin} ·{' '}
                                                {relativeTime(log.createdAt)}
                                            </p>
                                        </div>
                                    ))}
                                    {audit.length === 0 && (
                                        <p className="text-sm text-scholarly-slate">
                                            No admin actions recorded.
                                        </p>
                                    )}
                                </div>
                            </section>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

function Detail({ label, value }: { label: string; value: string }) {
    return (
        <div>
            <dt className="text-xs font-bold text-scholarly-slate">{label}</dt>
            <dd className="mt-1 text-sm font-semibold">{value}</dd>
        </div>
    );
}

AdminUserDetail.layout = () => ({
    breadcrumbs: [{ title: 'Users', href: '/admin-users' }],
});
