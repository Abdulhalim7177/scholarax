import { Trash2 } from 'lucide-react';

import { confirmAction } from '@/components/confirm-dialog';
import type { BuilderSection, SectionType } from '@/types/builder';
import EntriesEditor from './entries-editor';
import { controlClass, fieldId } from './field-input';
import TextEditor from './text-editor';

type Props = {
    section: BuilderSection;
    type: SectionType;
    initialEntry: string | null;
    onChange: (change: Partial<BuilderSection>) => void;
    onRemove: () => void;
};

/** One section: its heading, its content and whether it is printed. */
export default function SectionEditor({
    section,
    type,
    initialEntry,
    onChange,
    onRemove,
}: Props) {
    const remove = async () => {
        const hasContent =
            section.content.trim() !== '' || section.entries.length > 0;

        if (
            !hasContent ||
            (await confirmAction({
                title: `Remove “${section.title}”?`,
                description:
                    'Everything written in this section will be deleted. To keep it but leave it off the page, untick “Show in document” instead.',
                confirmLabel: 'Remove section',
            }))
        ) {
            onRemove();
        }
    };

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-end gap-3">
                <label className="min-w-0 flex-1 basis-56">
                    <span className="text-xs font-bold text-scholarly-slate">
                        Section heading
                    </span>
                    <input
                        value={section.title}
                        maxLength={120}
                        onChange={(event) =>
                            onChange({ title: event.target.value })
                        }
                        className={`${controlClass} mt-1.5 h-11 font-bold`}
                    />
                </label>
                <label className="flex h-11 items-center gap-2 text-sm">
                    <input
                        type="checkbox"
                        checked={section.isVisible}
                        onChange={(event) =>
                            onChange({ isVisible: event.target.checked })
                        }
                        className="size-4 accent-scholarly-blue"
                    />
                    Show in document
                </label>
                <button
                    type="button"
                    onClick={() => void remove()}
                    className="inline-flex h-11 items-center gap-2 rounded-lg px-3 text-sm font-bold text-scholarly-slate transition hover:bg-scholarly-coral-soft hover:text-scholarly-coral-dark"
                >
                    <Trash2 className="size-4" /> Remove section
                </button>
            </div>
            {type.entryName === null ? (
                <TextEditor
                    id={fieldId(section.key, 'content')}
                    label="Text"
                    value={section.content}
                    onChange={(content) => onChange({ content })}
                    placeholder="Start writing. Leave an empty line between paragraphs."
                />
            ) : (
                <EntriesEditor
                    section={section}
                    type={type}
                    initialEntry={initialEntry}
                    onChange={(entries) => onChange({ entries })}
                />
            )}
            <aside className="rounded-xl bg-scholarly-gold-soft px-4 py-3 text-sm leading-6">
                <h3 className="font-bold text-scholarly-gold-dark">
                    Worth knowing
                </h3>
                <ul className="mt-1 list-disc space-y-0.5 pl-5">
                    {type.tips.map((tip) => (
                        <li key={tip}>{tip}</li>
                    ))}
                </ul>
            </aside>
        </div>
    );
}
