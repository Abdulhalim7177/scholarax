import { Bookmark, CalendarDays, FileText, UserRound } from 'lucide-react';

import StatStrip, { Stat } from '@/components/stat-strip';
import type { DashboardMetrics } from '@/types/domain';

type Props = {
    metrics: DashboardMetrics;
};

export default function OverviewMetrics({ metrics }: Props) {
    return (
        <StatStrip label="Dashboard overview">
            <Stat
                icon={Bookmark}
                label="Saved scholarships"
                value={metrics.savedScholarships}
            />
            <Stat
                icon={FileText}
                label="Applications in progress"
                value={metrics.applicationsInProgress}
            />
            <Stat
                icon={CalendarDays}
                label="Upcoming deadlines"
                value={metrics.upcomingDeadlines}
            />
            <Stat
                icon={UserRound}
                label="Profile completion"
                value={`${metrics.profileCompletion}%`}
            />
        </StatStrip>
    );
}
