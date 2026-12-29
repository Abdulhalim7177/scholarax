import { ChevronDown, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { confirmAction } from '@/components/confirm-dialog';
import { entryHeading } from '@/lib/builder/fields';
import type {
    BuilderEntry,
    BuilderSection,
    SectionType,
} from '@/types/builder';
import FieldInput from './field-input';
import SortableList from './sortable-list';

type Props = {
    section: BuilderSection;
    type: SectionType;
    /** An entry to open straight away, chosen by a shortcut. */
    initialEntry: string | null;
    onChange: (entries: BuilderEntry[]) => void;
};

/** The entries of a section, such as each job or each degree. */
export default function EntriesEditor({
    section,
    type,
    initialEntry,
    onChange,
}: Props) {
    const { entries } = section;
    const [openId, setOpenId] = useState<string | null>(
        initialEntry ?? (entries.length === 1 ? entries[0].id : null),
    );

    const add = () => {
        const entry: BuilderEntry = { id: crypto.randomUUID() };
        onChange([...entries, entry]);
        setOpenId(entry.id);
    };

    const remove = async (entry: BuilderEntry, title: string) => {
        const isEmpty = Object.keys(entry).length === 1;

        if (
            isEmpty ||
            (await confirmAction({
                title: `Remove “${title}”?`,
                description: 'It will be taken out of this document only.',
                confirmLabel: 'Remove',
            }))
        ) {
            onChange(entries.filter((item) => item.id !== entry.id));
        }
    };

    return (
        <div>
            {entries.length > 0 && (
                <SortableList
                    items={entries}
                    keyOf={(entry) => entry.id}
                    nameOf={(entry) => entryHeading(entry, type).title}
                    onReorder={onChange}
                    className="space-y-2"
                >
                    {(entry, handle) => {
                        const { title, detail } = entryHeading(entry, type);
                        const isOpen = openId === entry.id;

                        return (
                            <div className="rounded-xl border border-scholarly-border">
                                <div className="flex items-center gap-1 p-2">
                                    {handle}
                                    <button
                                        type="button"
                                        aria-expanded={isOpen}
                                        onClick={() =>
                                            setOpenId(isOpen ? null : entry.id)
                                        }
                                        className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-1 py-1.5 text-left hover:text-scholarly-blue"
                                    >
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-sm font-bold">
                                                {title}
                                            </span>
                                            {detail !== '' && (
                                                <span className="block truncate text-xs text-scholarly-slate">
                                                    {detail}
                                                </span>
                                            )}
                                        </span>
                                        <span className="text-xs font-bold text-scholarly-blue">
                                            {isOpen ? 'Close' : 'Edit'}
                                        </span>
                                        <ChevronDown
                                            className={`size-4 shrink-0 text-scholarly-slate transition ${isOpen ? 'rotate-180' : ''}`}
                                        />
                                    </button>
                                    <button
                                        type="button"
                                        aria-label={`Remove ${title}`}
                                        onClick={() =>
                                            void remove(entry, title)
                                        }
                                        className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-scholarly-slate hover:bg-scholarly-coral-soft hover:text-scholarly-coral-dark"
                                    >
                                        <Trash2 className="size-4" />
                                    </button>
                                </div>
                                {isOpen && (
                                    <div className="grid grid-cols-1 gap-4 border-t border-scholarly-border-soft p-4 sm:grid-cols-2">
                                        {type.fields.map((field) => (
                                            <FieldInput
                                                key={field.name}
                                                field={field}
                                                scope={entry.id}
                                                values={entry}
                                                disabled={
                                                    field.name === 'end' &&
                                                    entry.current === true
                                                }
                                                onChange={(value) =>
                                                    onChange(
                                                        entries.map((item) =>
                                                            item.id === entry.id
                                                                ? {
                                                                      ...item,
                                                                      [field.name]:
                                                                          value,
                                                                  }
                                                                : item,
                                                        ),
                                                    )
                                                }
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>
                        );
                    }}
                </SortableList>
            )}
            <button
                type="button"
                onClick={add}
                disabled={entries.length >= 60}
                className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-scholarly-border-strong text-sm font-bold text-scholarly-blue transition hover:border-scholarly-blue hover:bg-scholarly-blue-white disabled:opacity-50"
            >
                <Plus className="size-4" />
                {entries.length === 0
                    ? `Add your first ${type.entryName}`
                    : `Add another ${type.entryName}`}
            </button>
        </div>
    );
}
