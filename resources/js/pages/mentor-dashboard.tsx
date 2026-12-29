import { Head, Link } from '@inertiajs/react';
import {
    Award,
    CheckCircle2,
    Clock3,
    HeartHandshake,
    UsersRound,
} from 'lucide-react';

import { firstNameOf } from '@/lib/format';
import MentorActivity from '@/layouts/mentor-dashboard/mentor-activity';
import MentorHeader from '@/layouts/mentor-dashboard/mentor-header';
import ReviewQueue from '@/layouts/mentor-dashboard/review-queue';
import type { MentorDashboardProps } from '@/types/domain';
import StatStrip, { Stat } from '@/components/stat-strip';

export default function MentorDashboard({
    mentor,
    stats,
    reviews,
    sessions,
    messages,
    impact,
}: MentorDashboardProps) {
    return (
        <>
            <Head title="Mentor dashboard" />
            <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6 lg:p-8">
                <div className="mx-auto max-w-7xl space-y-6">
                    <MentorHeader name={firstNameOf(mentor.name)} />
                    {stats.requests > 0 && (
                        <Link
                            href="/mentor-learners"
                            className="flex items-center justify-between gap-4 rounded-2xl bg-scholarly-gold-soft px-5 py-4 text-sm font-bold text-scholarly-gold-dark hover:underline"
                        >
                            {stats.requests === 1
                                ? '1 student is waiting for your reply'
                                : `${stats.requests} students are waiting for your reply`}
                            <span className="shrink-0">View requests</span>
                        </Link>
                    )}
                    <StatStrip>
                        <Stat
                            icon={UsersRound}
                            label="Active learners"
                            value={stats.activeLearners}
                            note={`${stats.newLearners} new this month`}
                        />
                        <Stat
                            icon={CheckCircle2}
                            label="Reviews completed"
                            value={stats.reviewsCompleted}
                            note="This month"
                        />
                        <Stat
                            icon={Award}
                            label="Mentor rating"
                            value={stats.rating}
                            note={`From ${stats.reviews} reviews`}
                        />
                        <Stat
                            icon={Clock3}
                            label="Response time"
                            value={stats.responseTime}
                            note="Your average"
                        />
                    </StatStrip>
                    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,0.8fr)]">
                        <ReviewQueue items={reviews} />
                        <MentorActivity
                            sessions={sessions}
                            messages={messages}
                        />
                    </div>
                    <section className="flex flex-col gap-5 rounded-2xl border border-scholarly-border bg-scholarly-sky p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
                        <div className="flex items-start gap-4">
                            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-scholarly-surface text-scholarly-blue shadow-sm">
                                <HeartHandshake className="size-6" />
                            </div>
                            <div>
                                <p className="text-xs font-bold text-scholarly-blue">
                                    Your mentor impact
                                </p>
                                <h2 className="mt-2 font-display text-2xl text-scholarly-navy">
                                    Small feedback can change a learner’s whole
                                    direction.
                                </h2>
                                <p className="mt-2 max-w-xl text-sm leading-6 text-scholarly-slate">
                                    You have helped {impact.learnersSupported}{' '}
                                    learners strengthen their applications in{' '}
                                    {impact.year}. Keep the momentum going.
                                </p>
                            </div>
                        </div>
                        <Link
                            href="/mentor-impact"
                            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-scholarly-blue px-4 py-3 text-sm font-bold whitespace-nowrap text-white hover:bg-scholarly-blue-dark"
                        >
                            View impact report
                        </Link>
                    </section>
                </div>
            </div>
        </>
    );
}

MentorDashboard.layout = () => ({
    breadcrumbs: [{ title: 'Mentor dashboard', href: '/mentor-dashboard' }],
});
