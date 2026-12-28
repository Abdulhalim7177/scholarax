import { homeIcon } from '@/lib/home-icons';
import type { HomeImpactStat } from '@/types/domain';

type ImpactStripProps = {
    stats: HomeImpactStat[];
};

const compactNumber = new Intl.NumberFormat('en', {
    notation: 'compact',
    maximumFractionDigits: 1,
});

export default function ImpactStrip({ stats }: ImpactStripProps) {
    if (stats.length === 0) {
        return null;
    }

    return (
        <section className="bg-scholarly-surface">
            <div className="mx-auto grid max-w-7xl grid-cols-3 divide-x divide-scholarly-border-soft px-5 py-10 sm:px-8 lg:px-10">
                {stats.map((stat) => {
                    const MetricIcon = homeIcon(stat.icon);

                    return (
                        <div
                            key={stat.key}
                            className="flex flex-col items-center gap-1 px-2 text-center"
                        >
                            <MetricIcon
                                className="size-5 text-scholarly-blue"
                                strokeWidth={1.8}
                            />
                            <div>
                                <p className="font-display text-3xl text-scholarly-navy sm:text-4xl">
                                    {compactNumber.format(stat.value)}
                                </p>
                                <p className="text-xs font-semibold text-scholarly-slate">
                                    {stat.label}
                                </p>
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
