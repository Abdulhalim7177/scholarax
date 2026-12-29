import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    Bookmark,
    CalendarDays,
    CheckCircle2,
    FileCheck2,
    FileText,
    Flag,
    Sparkles,
    UserRound,
    UsersRound,
} from 'lucide-react';
import PageHeader from '@/components/page-header';
import type { LucideIcon } from 'lucide-react';

import Pagination from '@/layouts/scholarships/pagination';
import { dashboardUrlFor } from '@/lib/dashboard-url';
import { relativeTime } from '@/lib/format';
import type { NotificationsProps } from '@/types/domain';

const icons: Record<string, LucideIcon> = {
    saved_scholarship: Bookmark,
    profile_updated: UserRound,
    task_completed: CheckCircle2,
    application_created: FileText,
    document_added: FileCheck2,
    status_changed: Sparkles,
    application_status_changed: Sparkles,
    document_reviewed: FileCheck2,
    review_requested: FileCheck2,
    deadline_reminder: CalendarDays,
    session_requested: CalendarDays,
    session_scheduled: CalendarDays,
    session_confirmed: CalendarDays,
    session_completed: CalendarDays,
    session_cancelled: CalendarDays,
    session_no_show: CalendarDays,
    mentorship_requested: UsersRound,
    mentorship_accepted: UsersRound,
    mentorship_declined: UsersRound,
    mentorship_updated: UsersRound,
    mentorship_ended: UsersRound,
    mentor_reviewed: Sparkles,
    content_reported: Flag,
};

export default function Notifications({ notifications }: NotificationsProps) {
    const { auth, unreadNotifications } = usePage().props;

    return (
        <>
            <Head title="Notifications" />
            <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6 lg:p-8">
                <div className="mx-auto max-w-4xl space-y-6">
                    <PageHeader
                        back={
                            <Link
                                href={dashboardUrlFor(auth.user)}
                                className="inline-flex items-center gap-2 text-sm font-bold text-scholarly-blue"
                            >
                                <ArrowLeft className="size-4" /> Back to
                                dashboard
                            </Link>
                        }
                        title="Notifications"
                        description="Updates about your applications, documents, and mentorship activity."
                    >
                        {unreadNotifications > 0 && (
                            <button
                                type="button"
                                onClick={() =>
                                    router.patch(
                                        '/notifications',
                                        {},
                                        { preserveScroll: true },
                                    )
                                }
                                className="h-11 rounded-xl border border-scholarly-border bg-scholarly-surface px-4 text-sm font-bold whitespace-nowrap hover:border-scholarly-blue hover:text-scholarly-blue"
                            >
                                Mark all {unreadNotifications} as read
                            </button>
                        )}
                    </PageHeader>
                    <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-5 sm:p-6">
                        <div className="divide-y divide-scholarly-border-soft">
                            {notifications.data.map((notification) => {
                                const Icon =
                                    icons[notification.type] ?? CheckCircle2;

                                return (
                                    <button
                                        key={notification.id}
                                        type="button"
                                        disabled={
                                            notification.isRead &&
                                            !notification.hasTarget
                                        }
                                        onClick={() =>
                                            router.patch(
                                                `/notifications/${notification.id}`,
                                            )
                                        }
                                        className="flex w-full items-start gap-4 rounded-lg px-2 py-4 text-left transition enabled:hover:bg-scholarly-blue-white"
                                    >
                                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-scholarly-blue-soft text-scholarly-blue">
                                            <Icon className="size-4" />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span
                                                className={`block text-sm ${notification.isRead ? 'font-semibold text-scholarly-slate' : 'font-bold'}`}
                                            >
                                                {notification.title}
                                            </span>
                                            {notification.body !== null && (
                                                <span className="mt-1 block text-xs leading-5 text-scholarly-slate">
                                                    {notification.body}
                                                </span>
                                            )}
                                        </span>
                                        <span className="flex shrink-0 items-center gap-2 text-xs text-scholarly-slate-light">
                                            {relativeTime(
                                                notification.createdAt,
                                            )}
                                            {!notification.isRead && (
                                                <span className="size-2 rounded-full bg-scholarly-blue">
                                                    <span className="sr-only">
                                                        Unread
                                                    </span>
                                                </span>
                                            )}
                                        </span>
                                    </button>
                                );
                            })}
                            {notifications.data.length === 0 && (
                                <p className="py-14 text-center text-sm text-scholarly-slate">
                                    You have no notifications yet. Activity will
                                    appear here as you use Scholarly.
                                </p>
                            )}
                        </div>
                        <Pagination paginator={notifications} />
                    </section>
                </div>
            </div>
        </>
    );
}

Notifications.layout = () => ({
    breadcrumbs: [{ title: 'Notifications', href: '/notifications' }],
});
