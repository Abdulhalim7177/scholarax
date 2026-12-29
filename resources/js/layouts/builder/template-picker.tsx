import { useEffect, useMemo, useRef, useState } from 'react';

import { usePdf } from '@/hooks/use-pdf';
import type { BuilderTemplate, PrintableDocument } from '@/types/builder';
import PageCanvas from './page-canvas';

/** The first page of a template, drawn once it scrolls into view. */
export function TemplateThumbnail({
    source,
    name,
}: {
    source: PrintableDocument;
    name: string;
}) {
    const frame = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(0);
    const { pages, failed } = usePdf(width > 0 ? source : null, 300);

    useEffect(() => {
        const element = frame.current;

        if (!element) {
            return;
        }

        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                setWidth(Math.floor(entry.boundingClientRect.width));
                observer.disconnect();
            }
        });
        observer.observe(element);

        return () => observer.disconnect();
    }, []);

    return (
        <div
            ref={frame}
            className="aspect-[210/297] w-full overflow-hidden bg-white"
        >
            {pages.length > 0 ? (
                <PageCanvas
                    page={pages[0]}
                    width={width}
                    label={`${name} template preview`}
                />
            ) : (
                <p className="flex h-full items-center justify-center text-xs text-[#52606d]">
                    {failed ? 'Preview not available' : 'Loading preview…'}
                </p>
            )}
        </div>
    );
}

type Props = {
    templates: BuilderTemplate[];
    selectedId: number | null;
    onSelect: (template: BuilderTemplate) => void;
    /** Builds the page each preview shows. */
    preview: (template: BuilderTemplate) => PrintableDocument;
    className?: string;
};

/** Templates to choose from, each shown as a real page. */
export default function TemplatePicker({
    templates,
    selectedId,
    onSelect,
    preview,
    className = 'grid-cols-2',
}: Props) {
    return (
        <ul className={`grid gap-4 ${className}`}>
            {templates.map((template) => (
                <TemplateOption
                    key={template.id}
                    template={template}
                    isSelected={selectedId === template.id}
                    onSelect={onSelect}
                    preview={preview}
                />
            ))}
        </ul>
    );
}

function TemplateOption({
    template,
    isSelected,
    onSelect,
    preview,
}: Pick<Props, 'onSelect' | 'preview'> & {
    template: BuilderTemplate;
    isSelected: boolean;
}) {
    // Selecting a template must not make every preview draw again.
    const source = useMemo(() => preview(template), [preview, template]);

    return (
        <li>
            <button
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelect(template)}
                className="group flex h-full w-full flex-col overflow-hidden rounded-xl border border-scholarly-border bg-scholarly-surface text-left transition hover:border-scholarly-blue aria-pressed:border-scholarly-blue aria-pressed:ring-2 aria-pressed:ring-scholarly-blue"
            >
                {/* Otherwise the button would be named after a whole page. */}
                <span
                    aria-hidden
                    className="block w-full border-b border-scholarly-border bg-scholarly-sky p-3"
                >
                    <TemplateThumbnail source={source} name={template.name} />
                </span>
                <span className="block p-3">
                    <span className="block text-sm font-bold group-hover:text-scholarly-blue">
                        {template.name}
                        {isSelected && ' (selected)'}
                    </span>
                    {template.recommended && (
                        <span className="mt-0.5 block text-xs font-bold text-scholarly-teal-dark">
                            Good for most people
                        </span>
                    )}
                    <span className="mt-1 block text-xs leading-5 text-scholarly-slate">
                        {template.description}
                    </span>
                </span>
            </button>
        </li>
    );
}
