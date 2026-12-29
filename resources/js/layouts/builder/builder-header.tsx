import { Link } from '@inertiajs/react';
import { MessageCircleQuestion } from 'lucide-react';
import type { ReactNode } from 'react';

import PageHeader from '@/components/page-header';
import type { BuilderMode } from '@/types/builder';

const modes: Array<{ value: BuilderMode; label: string }> = [
    { value: 'cv', label: 'CV' },
    { value: 'sop', label: 'SOP' },
];

type Props = {
    mode: BuilderMode;
    onSwitch: (mode: BuilderMode) => void;
    back?: ReactNode;
};

/** The title of the builder and the switch between its two halves. */
export default function BuilderHeader({ mode, onSwitch, back }: Props) {
    return (
        <PageHeader
            title="CV & SOP Builder"
            description="Write your CV and statement of purpose, see the finished pages as you type, and attach them to your applications."
            back={back}
        >
            <div
                role="group"
                aria-label="Kind of document"
                className="inline-flex rounded-xl border border-scholarly-border bg-scholarly-surface p-1"
            >
                {modes.map(({ value, label }) => (
                    <button
                        key={value}
                        type="button"
                        aria-pressed={mode === value}
                        onClick={() => mode !== value && onSwitch(value)}
                        className="h-9 rounded-lg px-4 text-sm font-bold text-scholarly-slate transition hover:text-scholarly-blue aria-pressed:bg-scholarly-blue aria-pressed:text-white"
                    >
                        {label}
                    </button>
                ))}
            </div>
            <Link
                href="/mentors"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-scholarly-border bg-scholarly-surface px-4 text-sm font-bold text-scholarly-blue transition hover:border-scholarly-blue"
            >
                <MessageCircleQuestion className="size-4" /> Ask a Mentor
            </Link>
        </PageHeader>
    );
}
