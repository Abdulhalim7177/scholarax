import type { LucideIcon } from 'lucide-react';
import { Children } from 'react';
import type { ReactNode } from 'react';

type StatProps = {
    icon?: LucideIcon;
    label: string;
    value: ReactNode;
    note?: ReactNode;
    /** Draws the eye to a figure that needs action. */
    alert?: boolean;
};

/**
 * One figure inside a StatStrip.
 */
export function Stat({ icon: Icon, label, value, note, alert }: StatProps) {
    return (
        <div className="flex min-w-0 flex-col bg-scholarly-surface p-4 sm:px-6 sm:py-5">
            <dt className="flex items-start gap-2 text-xs leading-5 font-medium text-scholarly-slate sm:text-sm">
                {Icon && (
                    <Icon
                        aria-hidden
                        className="mt-0.5 hidden size-4 shrink-0 text-scholarly-slate-light sm:block"
                    />
                )}
                {label}
            </dt>
            <dd className="pt-2">
                <span
                    className={`block font-display text-3xl leading-none tracking-[-0.01em] sm:text-4xl ${alert ? 'text-scholarly-coral-dark' : 'text-scholarly-navy'}`}
                >
                    {value}
                </span>
                {note && (
                    <span className="mt-2 block text-xs text-scholarly-slate">
                        {note}
                    </span>
                )}
            </dd>
        </div>
    );
}

/**
 * A page's key figures, ruled into one panel instead of separate cards.
 */
export default function StatStrip({
    label = 'Key figures',
    children,
}: {
    label?: string;
    children: ReactNode;
}) {
    const columns =
        Children.count(children) === 3
            ? 'grid-cols-3 max-sm:[&_dt]:min-h-10'
            : 'grid-cols-2 lg:grid-cols-4';

    return (
        <dl
            aria-label={label}
            className={`grid gap-px overflow-hidden rounded-2xl border border-scholarly-border bg-scholarly-border ${columns}`}
        >
            {children}
        </dl>
    );
}
