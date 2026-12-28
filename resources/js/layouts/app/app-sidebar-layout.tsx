import { usePage } from '@inertiajs/react';

import { AdminSidebar } from '@/components/admin-sidebar';
import { MentorSidebar } from '@/components/mentor-sidebar';
import { AppContent } from '@/components/app-content';
import { AppShell } from '@/components/app-shell';
import { AppSidebar } from '@/components/app-sidebar';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
import type { AppLayoutProps } from '@/types';

/**
 * Keep each role's own navigation on pages every role can open.
 */
function RoleSidebar() {
    const role = usePage().props.auth.user?.role;

    if (role === 'admin') {
        return <AdminSidebar />;
    }

    return role === 'mentor' ? <MentorSidebar /> : <AppSidebar />;
}

export default function AppSidebarLayout({
    children,
    breadcrumbs = [],
}: AppLayoutProps) {
    return (
        <AppShell variant="sidebar">
            <RoleSidebar />
            <AppContent variant="sidebar" className="min-w-0 overflow-x-clip">
                <AppSidebarHeader breadcrumbs={breadcrumbs} />
                {children}
            </AppContent>
        </AppShell>
    );
}
