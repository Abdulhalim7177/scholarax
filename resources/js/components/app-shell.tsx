import { router, usePage } from '@inertiajs/react';
import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { SidebarProvider, useSidebar } from '@/components/ui/sidebar';
import { purgeDrafts } from '@/lib/builder/draft-storage';
import type { AppVariant } from '@/types';

type Props = {
    children: ReactNode;
    variant?: AppVariant;
};

/** Close the phone menu once it has taken someone to another page. */
function CloseMenuOnNavigate() {
    const { setOpenMobile } = useSidebar();

    useEffect(
        () => router.on('navigate', () => setOpenMobile(false)),
        [setOpenMobile],
    );

    return null;
}

/** Remove unsaved documents that someone else left in this browser. */
function PurgeDrafts() {
    const userId = usePage().props.auth.user.id;

    useEffect(() => purgeDrafts(userId), [userId]);

    return null;
}

export function AppShell({ children, variant = 'sidebar' }: Props) {
    const isOpen = usePage().props.sidebarOpen;

    if (variant === 'header') {
        return (
            <div className="flex min-h-screen w-full flex-col">{children}</div>
        );
    }

    return (
        <SidebarProvider defaultOpen={isOpen}>
            <CloseMenuOnNavigate />
            <PurgeDrafts />
            {children}
        </SidebarProvider>
    );
}
