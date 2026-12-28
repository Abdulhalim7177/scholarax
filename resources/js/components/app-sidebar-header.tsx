import { Link, usePage } from '@inertiajs/react';
import { Bell } from 'lucide-react';

import { Breadcrumbs } from '@/components/breadcrumbs';
import { SidebarTrigger } from '@/components/ui/sidebar';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    const { unreadNotifications } = usePage().props;

    return (
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b border-scholarly-border bg-scholarly-surface px-4 transition-[width,height] ease-linear sm:px-6">
            <div className="flex min-w-0 items-center gap-2">
                <SidebarTrigger className="-ml-1" />
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>
            <Link
                href="/notifications"
                aria-label={
                    unreadNotifications > 0
                        ? `Notifications, ${unreadNotifications} unread`
                        : 'Notifications'
                }
                className="relative ml-auto flex size-10 shrink-0 items-center justify-center rounded-xl text-scholarly-slate transition hover:bg-scholarly-blue-soft hover:text-scholarly-blue"
            >
                <Bell className="size-5" />
                {unreadNotifications > 0 && (
                    <span
                        aria-hidden
                        className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-scholarly-alert px-1 text-[10px] font-bold text-white"
                    >
                        {unreadNotifications > 99 ? '99+' : unreadNotifications}
                    </span>
                )}
            </Link>
        </header>
    );
}
