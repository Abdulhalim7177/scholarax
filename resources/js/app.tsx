import { createInertiaApp } from '@inertiajs/react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { FlashToasts } from '@/components/flash-toasts';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import AdminLayout from '@/layouts/admin-layout';
import MentorLayout from '@/layouts/mentor-layout';
import SettingsLayout from '@/layouts/settings/layout';

const appName = import.meta.env.VITE_APP_NAME || 'Scholarly';

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    layout: (name) => {
        switch (true) {
            case name === 'welcome':
                return null;
            case name.startsWith('auth/'):
                return AuthLayout;
            case name === 'admin-dashboard':
            case name.startsWith('admin-'):
                return AdminLayout;
            // Students browse public mentor profiles from their own workspace.
            case name === 'mentor-show':
                return AppLayout;
            case name === 'mentor-dashboard':
            case name.startsWith('mentor-'):
                return MentorLayout;
            case name.startsWith('settings/'):
            case name.startsWith('teams/'):
                return [AppLayout, SettingsLayout];
            default:
                return AppLayout;
        }
    },
    strictMode: true,
    withApp(app) {
        return (
            <TooltipProvider delayDuration={0}>
                <FlashToasts />
                {app}
                <ConfirmDialog />
                <Toaster />
            </TooltipProvider>
        );
    },
    progress: {
        color: '#4B5563',
    },
});

// This will set light / dark mode on load...
initializeTheme();
