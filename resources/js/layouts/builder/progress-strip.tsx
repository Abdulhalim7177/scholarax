import { ArrowRight } from 'lucide-react';

import type { BuilderProgress } from '@/types/builder';

type Props = {
    progress: BuilderProgress;
    /** Opens the part of the document the next action is about. */
    onAct: (action: BuilderProgress['nextAction']) => void;
};

/** How far along a document is, and the most useful thing to do next. */
export default function ProgressStrip({ progress, onAct }: Props) {
    const { nextAction } = progress;

    return (
        <dl
            aria-label="Progress"
            className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-scholarly-border bg-scholarly-border lg:grid-cols-[1fr_1fr_1.6fr]"
        >
            <div className="bg-scholarly-surface p-4 sm:px-6">
                <dt className="text-xs font-medium text-scholarly-slate sm:text-sm">
                    Strength score
                </dt>
                <dd className="mt-1.5">
                    <span className="font-display text-3xl leading-none">
                        {progress.strength}%
                    </span>
                    <span
                        aria-hidden
                        className="mt-2.5 block h-1.5 overflow-hidden rounded-full bg-scholarly-blue-soft"
                    >
                        <span
                            className="block h-full rounded-full bg-scholarly-blue transition-[width] duration-500 motion-reduce:transition-none"
                            style={{ width: `${progress.strength}%` }}
                        />
                    </span>
                    <span className="mt-1.5 block text-xs text-scholarly-slate">
                        {progress.strengthLabel}
                    </span>
                </dd>
            </div>
            <div className="bg-scholarly-surface p-4 sm:px-6">
                <dt className="text-xs font-medium text-scholarly-slate sm:text-sm">
                    Sections complete
                </dt>
                <dd className="mt-1.5">
                    <span className="font-display text-3xl leading-none">
                        {progress.completedSections}
                        <span className="text-xl text-scholarly-slate">
                            {' '}
                            of {progress.totalSections}
                        </span>
                    </span>
                </dd>
            </div>
            <div className="col-span-2 flex items-center justify-between gap-4 bg-scholarly-surface p-4 sm:px-6 lg:col-span-1">
                <div>
                    <dt className="text-xs font-medium text-scholarly-slate sm:text-sm">
                        Next best action
                    </dt>
                    <dd className="mt-1.5 font-bold text-balance">
                        {nextAction.label}
                    </dd>
                </div>
                <button
                    type="button"
                    onClick={() => onAct(nextAction)}
                    className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-scholarly-blue-soft px-4 text-sm font-bold text-scholarly-blue transition hover:bg-scholarly-blue hover:text-white"
                >
                    Do this <ArrowRight className="size-4" />
                </button>
            </div>
        </dl>
    );
}
