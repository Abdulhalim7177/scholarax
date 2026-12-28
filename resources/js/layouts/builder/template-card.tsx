import { Check, FileText } from 'lucide-react';

import type { BuilderAccent, BuilderTemplatePayload } from '@/types/domain';

type TemplateCardProps = {
    template: BuilderTemplatePayload;
    selected: boolean;
    onSelect: () => void;
};

const accentClasses: Record<BuilderAccent, string> = {
    blue: 'bg-scholarly-blue-soft text-scholarly-blue',
    teal: 'bg-scholarly-teal-soft text-scholarly-teal-dark',
    gold: 'bg-scholarly-gold-soft text-scholarly-gold-dark',
};

export default function TemplateCard({
    template,
    selected,
    onSelect,
}: TemplateCardProps) {
    return (
        <button
            type="button"
            onClick={onSelect}
            className={`relative w-full rounded-xl border p-4 text-left transition ${selected ? 'border-scholarly-blue bg-scholarly-blue-white shadow-sm' : 'border-scholarly-border bg-scholarly-surface hover:border-scholarly-border-strong'}`}
        >
            <div className="flex items-start gap-3">
                <span
                    className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${accentClasses[template.accent]}`}
                >
                    <FileText className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-scholarly-navy">
                        {template.name}
                        {template.recommended && (
                            <span className="ml-2 text-xs font-semibold text-scholarly-blue">
                                Recommended
                            </span>
                        )}
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-scholarly-slate">
                        {template.description}
                    </span>
                </span>
                <span
                    className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${selected ? 'border-scholarly-blue bg-scholarly-blue text-white' : 'border-scholarly-border text-transparent'}`}
                >
                    <Check className="size-3" />
                </span>
            </div>
        </button>
    );
}
