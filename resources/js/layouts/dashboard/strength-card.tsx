type Props = {
    title: string;
    score: number;
    caption: string;
    body: string;
    tone: 'teal' | 'blue';
};

export default function StrengthCard({
    title,
    score,
    caption,
    body,
    tone,
}: Props) {
    return (
        <div className="flex items-center gap-5 rounded-2xl bg-scholarly-blue-white p-5">
            <div className="relative size-20 shrink-0">
                <svg
                    viewBox="0 0 80 80"
                    className="size-full -rotate-90"
                    aria-hidden
                >
                    <circle
                        cx="40"
                        cy="40"
                        r="35"
                        fill="none"
                        strokeWidth="6"
                        className="stroke-scholarly-border"
                    />
                    <circle
                        cx="40"
                        cy="40"
                        r="35"
                        fill="none"
                        strokeWidth="6"
                        strokeLinecap="round"
                        pathLength={100}
                        strokeDasharray={`${score} 100`}
                        className={
                            tone === 'teal'
                                ? 'stroke-scholarly-teal'
                                : 'stroke-scholarly-blue'
                        }
                    />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-lg font-bold text-scholarly-navy">
                    {score}%
                </span>
            </div>
            <div>
                <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold">{title}</h3>
                    <span
                        className={`w-fit rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap ${tone === 'teal' ? 'bg-scholarly-teal-soft text-scholarly-teal-dark' : 'bg-scholarly-blue-soft text-scholarly-blue'}`}
                    >
                        {caption}
                    </span>
                </div>
                <p className="mt-2 text-sm leading-6 text-scholarly-slate">
                    {body}
                </p>
            </div>
        </div>
    );
}
