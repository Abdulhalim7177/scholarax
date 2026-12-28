import { dashboard } from '@/routes';
import type { User } from '@/types';

/**
 * Get the dashboard that belongs to the user's role.
 */
export function dashboardUrlFor(user: User | null | undefined): string {
    if (user?.role === 'admin') {
        return '/admin-dashboard';
    }

    if (user?.role === 'mentor') {
        return '/mentor-dashboard';
    }

    return dashboard.url();
}
