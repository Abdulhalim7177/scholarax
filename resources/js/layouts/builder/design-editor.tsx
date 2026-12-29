import { ListOrdered } from 'lucide-react';

import { sampleDocument } from '@/lib/builder/sample';
import type {
    BuilderDraft,
    BuilderTemplate,
    PrintableDocument,
    StyleOptions,
} from '@/types/builder';
import StylePanel from './style-panel';
import TemplatePicker from './template-picker';

type Props = {
    draft: BuilderDraft;
    printable: PrintableDocument;
    /** Whether there is enough of the student's own text to show. */
    hasContent: boolean;
    templates: BuilderTemplate[];
    options: StyleOptions;
    onChange: (change: Partial<BuilderDraft>) => void;
};

/** Choosing a template and adjusting it. Neither changes any text. */
export default function DesignEditor({
    draft,
    printable,
    hasContent,
    templates,
    options,
    onChange,
}: Props) {
    const selected = templates.find(({ id }) => id === draft.templateId);
    const place = (key: string): number => {
        const index = selected?.sectionKeys.indexOf(key) ?? -1;

        return index === -1 ? Infinity : index;
    };
    const suggested = draft.sections.toSorted((a, b) =>
        place(a.key) === place(b.key) ? 0 : place(a.key) - place(b.key),
    );
    const isReordered = suggested.some(
        (section, index) => section !== draft.sections[index],
    );

    return (
        <div className="space-y-8">
            <div>
                <p className="mb-4 text-sm leading-6 text-scholarly-slate">
                    {hasContent
                        ? 'These show your own document. Switching never changes what you wrote.'
                        : 'These show example content until you have written more. Switching never changes what you wrote.'}
                </p>
                <TemplatePicker
                    templates={templates}
                    selectedId={draft.templateId}
                    onSelect={(template) =>
                        onChange({ templateId: template.id })
                    }
                    preview={(template) =>
                        hasContent
                            ? { ...printable, design: template.design }
                            : sampleDocument(
                                  printable.type,
                                  template.design,
                                  template.sectionKeys,
                              )
                    }
                />
                {selected && isReordered && (
                    <button
                        type="button"
                        onClick={() => onChange({ sections: suggested })}
                        className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl border border-scholarly-border px-4 py-2 text-sm font-bold text-scholarly-blue transition hover:border-scholarly-blue"
                    >
                        <ListOrdered className="size-4 shrink-0" /> Put sections
                        in the {selected.name} order
                    </button>
                )}
            </div>
            <div>
                <h3 className="mb-4 font-display text-xl">Style</h3>
                <StylePanel
                    design={printable.design}
                    settings={draft.settings}
                    options={options}
                    onChange={(settings) => onChange({ settings })}
                />
            </div>
        </div>
    );
}
