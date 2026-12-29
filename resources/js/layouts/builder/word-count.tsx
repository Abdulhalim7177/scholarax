import { countCharacters, countWords } from '@/lib/builder/text';

type Props = { text: string; limit: number };

/** The length of a whole statement against the limit it has to meet. */
export default function WordCount({ text, limit }: Props) {
    const words = countWords(text);
    const remaining = limit - words;
    const isOver = limit > 0 && remaining < 0;

    return (
        <section
            aria-label="Statement length"
            className={`rounded-xl border px-4 py-3 text-sm ${isOver ? 'border-scholarly-coral bg-scholarly-coral-soft' : 'border-scholarly-border bg-scholarly-blue-white'}`}
        >
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p>
                    <strong>{words.toLocaleString()}</strong>
                    {limit > 0 && ` of ${limit.toLocaleString()}`} words
                    <span className="text-scholarly-slate">
                        , {countCharacters(text).toLocaleString()} characters
                        without spaces
                    </span>
                </p>
                <p
                    className={
                        isOver
                            ? 'font-bold text-scholarly-coral-dark'
                            : 'text-scholarly-slate'
                    }
                >
                    {limit === 0
                        ? 'No word limit set'
                        : isOver
                          ? `${(-remaining).toLocaleString()} over the limit`
                          : `${remaining.toLocaleString()} left`}
                </p>
            </div>
            {limit > 0 && (
                <div
                    aria-hidden
                    className="mt-2 h-1.5 overflow-hidden rounded-full bg-scholarly-blue-soft"
                >
                    <div
                        className={`h-full rounded-full ${isOver ? 'bg-scholarly-alert' : 'bg-scholarly-blue'}`}
                        style={{
                            width: `${Math.min(100, (words / limit) * 100)}%`,
                        }}
                    />
                </div>
            )}
        </section>
    );
}
