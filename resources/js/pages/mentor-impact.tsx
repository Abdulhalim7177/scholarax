import { Head } from '@inertiajs/react';
import {
    ArrowUpRight,
    Award,
    HeartHandshake,
    Star,
    TrendingUp,
    UsersRound,
} from 'lucide-react';

import type { MentorImpactProps } from '@/types/domain';
import PageHeader from '@/components/page-header';
import BarChart from '@/components/bar-chart';
import StatStrip, { Stat } from '@/components/stat-strip';

export default function MentorImpact({
    stats,
    series,
    helpfulness,
    voices,
}: MentorImpactProps) {
    return (
        <>
            <Head title="Impact and insights" />
            <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6 lg:p-8">
                <div className="mx-auto max-w-7xl space-y-6">
                    <PageHeader
                        title="Impact & insights"
                        description="See how your time, feedback, and encouragement are helping learners move forward."
                    >
                        <a
                            href="/mentor-impact/export"
                            className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-xl border border-scholarly-border bg-scholarly-surface px-4 text-sm font-bold whitespace-nowrap hover:border-scholarly-blue hover:text-scholarly-blue sm:self-auto"
                        >
                            Download report <ArrowUpRight className="size-4" />
                        </a>
                    </PageHeader>
                    <StatStrip>
                        <Stat
                            icon={UsersRound}
                            label="Learners supported"
                            value={stats.learners}
                            note="This year"
                        />
                        <Stat
                            icon={TrendingUp}
                            label="Application progress"
                            value={`${stats.progress}%`}
                            note="Across active applications"
                        />
                        <Stat
                            icon={Star}
                            label="Average rating"
                            value={stats.rating}
                            note={`${stats.reviews} learner reviews`}
                        />
                        <Stat
                            icon={Award}
                            label="Offer success rate"
                            value={`${stats.offerRate}%`}
                            note="For completed journeys"
                        />
                    </StatStrip>
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(300px,0.7fr)]">
                        <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h2 className="text-lg font-bold tracking-[-0.01em]">
                                        Learner outcomes
                                    </h2>
                                    <p className="mt-1 text-sm text-scholarly-slate">
                                        Completed sessions across the last six
                                        months.
                                    </p>
                                </div>
                                <TrendingUp className="size-5 text-scholarly-teal" />
                            </div>
                            <div className="mt-6">
                                <BarChart
                                    title="Completed sessions, last six months"
                                    categories={series.map(
                                        (point) => point.label,
                                    )}
                                    series={[
                                        {
                                            label: 'Completed sessions',
                                            color: 'bg-scholarly-blue',
                                            values: series.map((point) =>
                                                Number(point.value),
                                            ),
                                        },
                                    ]}
                                />
                            </div>
                        </section>
                        <section className="rounded-2xl border border-scholarly-border bg-scholarly-navy p-6 text-white">
                            <div className="flex size-11 items-center justify-center rounded-xl bg-white/10 text-scholarly-gold">
                                <HeartHandshake className="size-5" />
                            </div>
                            <h2 className="mt-5 font-display text-2xl">
                                Your feedback lands.
                            </h2>
                            <p className="mt-3 text-sm leading-6 text-white/65">
                                Learners say your comments are clearest when you
                                pair one honest observation with one practical
                                next step.
                            </p>
                            <div className="mt-6 border-t border-white/10 pt-5">
                                <p className="text-3xl font-bold">
                                    {helpfulness}%
                                </p>
                                <p className="mt-1 text-xs text-white/60">
                                    of learners rated your feedback helpful
                                </p>
                            </div>
                        </section>
                    </div>
                    <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-6">
                        <h2 className="text-lg font-bold tracking-[-0.01em]">
                            Learner voices
                        </h2>
                        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
                            {voices.map((voice) => (
                                <blockquote
                                    key={`${voice.learner}-${voice.quote}`}
                                    className="rounded-xl bg-scholarly-blue-white p-4 text-sm leading-6 text-scholarly-slate"
                                >
                                    “{voice.quote}”
                                    <footer className="mt-3 text-xs font-bold text-scholarly-navy">
                                        {voice.learner}
                                    </footer>
                                </blockquote>
                            ))}
                            {voices.length === 0 && (
                                <p className="rounded-xl bg-scholarly-blue-white p-4 text-sm text-scholarly-slate">
                                    Learner reviews will appear here once they
                                    share feedback.
                                </p>
                            )}
                        </div>
                    </section>
                </div>
            </div>
        </>
    );
}

MentorImpact.layout = () => ({
    breadcrumbs: [{ title: 'Impact & insights', href: '/mentor-impact' }],
});
