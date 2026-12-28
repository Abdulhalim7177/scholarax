type Series = {
    label: string;
    /** Tailwind background class for the bar and its legend key. */
    color: string;
    values: number[];
};

type Props = {
    /** Describes the chart to people using a screen reader. */
    title: string;
    categories: string[];
    series: Series[];
};

/**
 * Pick a round axis maximum that is at least the largest value.
 */
function axisMaximum(largest: number): number {
    if (largest <= 4) {
        return 4;
    }

    const step = 10 ** Math.floor(Math.log10(largest));

    return (
        [1, 2, 4, 6, 8, 10]
            .map((multiple) => multiple * step)
            .find((candidate) => candidate >= largest) ?? largest
    );
}

/**
 * A small grouped bar chart with real values on the axis and on each bar.
 */
export default function BarChart({ title, categories, series }: Props) {
    const maximum = axisMaximum(
        Math.max(0, ...series.flatMap((item) => item.values)),
    );

    return (
        <figure>
            {series.length > 1 && (
                <figcaption className="mb-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-scholarly-slate">
                    {series.map((item) => (
                        <span
                            key={item.label}
                            className="inline-flex items-center gap-2"
                        >
                            <span
                                className={`size-2.5 rounded-xs ${item.color}`}
                            />
                            {item.label}
                        </span>
                    ))}
                </figcaption>
            )}
            <div aria-hidden className="flex gap-3">
                <div className="flex h-52 flex-col justify-between text-right text-xs leading-none text-scholarly-slate-light tabular-nums">
                    <span>{maximum}</span>
                    <span>{maximum / 2}</span>
                    <span>0</span>
                </div>
                <div className="min-w-0 flex-1">
                    <div className="relative flex h-52 items-end border-b border-scholarly-border-strong">
                        <div className="absolute inset-x-0 top-0 border-t border-scholarly-border-soft" />
                        <div className="absolute inset-x-0 top-1/2 border-t border-scholarly-border-soft" />
                        {categories.map((category, index) => (
                            <div
                                key={category}
                                className="relative flex h-full flex-1 items-end justify-center gap-0.5 px-1"
                            >
                                {series.map((item) => {
                                    const value = item.values[index] ?? 0;

                                    return (
                                        <div
                                            key={item.label}
                                            title={`${category}: ${value} ${item.label.toLowerCase()}`}
                                            className="flex h-full max-w-9 flex-1 flex-col justify-end"
                                        >
                                            {value > 0 && (
                                                <span className="mb-1 text-center text-xs font-semibold text-scholarly-navy tabular-nums">
                                                    {value}
                                                </span>
                                            )}
                                            <div
                                                className={`shrink-0 rounded-t ${item.color}`}
                                                style={{
                                                    height: `${(value / maximum) * 100}%`,
                                                }}
                                            />
                                        </div>
                                    );
                                })}
                            </div>
                        ))}
                    </div>
                    <div className="mt-2 flex text-center text-xs text-scholarly-slate">
                        {categories.map((category) => (
                            <span key={category} className="flex-1">
                                {category}
                            </span>
                        ))}
                    </div>
                </div>
            </div>
            <table className="sr-only">
                <caption>{title}</caption>
                <thead>
                    <tr>
                        <th scope="col">Period</th>
                        {series.map((item) => (
                            <th key={item.label} scope="col">
                                {item.label}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {categories.map((category, index) => (
                        <tr key={category}>
                            <th scope="row">{category}</th>
                            {series.map((item) => (
                                <td key={item.label}>
                                    {item.values[index] ?? 0}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </figure>
    );
}
