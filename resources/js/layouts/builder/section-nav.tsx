import {
    Briefcase,
    Circle,
    CircleCheck,
    EyeOff,
    Palette,
    Plus,
    ScrollText,
    UserRound,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { BuilderMode, BuilderSection, SectionType } from '@/types/builder';
import SortableList from './sortable-list';

const itemClass =
    'flex min-h-10 w-full min-w-0 items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm font-semibold text-scholarly-navy transition hover:bg-scholarly-blue-white aria-[current]:bg-scholarly-blue-soft aria-[current]:text-scholarly-blue';

type Props = {
    mode: BuilderMode;
    sections: BuilderSection[];
    completed: Record<string, boolean>;
    /** The part being edited: a section key, or one of the fixed parts. */
    view: string;
    onView: (view: string) => void;
    onReorder: (sections: BuilderSection[]) => void;
    /** Section types that can still be added. */
    available: SectionType[];
    onAdd: (type: SectionType) => void;
};

function FixedItem({
    icon: Icon,
    label,
    view,
    current,
    onView,
}: {
    icon: LucideIcon;
    label: string;
    view: string;
    current: string;
    onView: (view: string) => void;
}) {
    return (
        <button
            type="button"
            aria-current={current === view || undefined}
            onClick={() => onView(view)}
            className={itemClass}
        >
            <Icon className="size-4 shrink-0 text-scholarly-slate" />
            {label}
        </button>
    );
}

/** The parts of a document, in the order they are printed. */
export default function SectionNav({
    mode,
    sections,
    completed,
    view,
    onView,
    onReorder,
    available,
    onAdd,
}: Props) {
    const detailsLabel =
        mode === 'cv' ? 'Personal information' : 'Statement details';

    return (
        <nav aria-label="Document sections">
            {/* A list of links would push the form off a phone screen. */}
            <label className="block @3xl:hidden">
                <span className="text-xs font-bold text-scholarly-slate">
                    Editing
                </span>
                <select
                    value={view}
                    onChange={(event) => onView(event.target.value)}
                    className="mt-1 h-11 w-full rounded-xl border border-scholarly-border bg-scholarly-surface px-3 text-sm font-bold"
                >
                    <option value="details">{detailsLabel}</option>
                    {mode === 'sop' && (
                        <option value="whole">Whole statement</option>
                    )}
                    <optgroup label="Sections">
                        {sections.map((section) => (
                            <option key={section.key} value={section.key}>
                                {section.title || 'Untitled section'}
                                {completed[section.key] ? ' ✓' : ''}
                            </option>
                        ))}
                    </optgroup>
                    <option value="order">Reorder sections</option>
                    <option value="design">Template and style</option>
                    <option value="applications">Applications</option>
                </select>
            </label>
            <div className="hidden space-y-1 @3xl:block">
                <FixedItem
                    icon={mode === 'cv' ? UserRound : ScrollText}
                    label={detailsLabel}
                    view="details"
                    current={view}
                    onView={onView}
                />
                {mode === 'sop' && (
                    <FixedItem
                        icon={ScrollText}
                        label="Whole statement"
                        view="whole"
                        current={view}
                        onView={onView}
                    />
                )}
            </div>
            <div
                className={`mt-2 border-y border-scholarly-border-soft py-2 ${view === 'order' ? '' : 'hidden'} @3xl:block`}
            >
                <SortableList
                    items={sections}
                    keyOf={(section) => section.key}
                    nameOf={(section) => section.title || 'Untitled section'}
                    onReorder={onReorder}
                >
                    {(section, handle) => (
                        <div className="flex items-center">
                            {handle}
                            <button
                                type="button"
                                aria-current={view === section.key || undefined}
                                onClick={() => onView(section.key)}
                                className={itemClass}
                            >
                                <span className="min-w-0 flex-1 break-words">
                                    {section.title || 'Untitled section'}
                                </span>
                                {!section.isVisible ? (
                                    <EyeOff
                                        aria-label="Hidden"
                                        className="size-4 shrink-0 text-scholarly-slate"
                                    />
                                ) : completed[section.key] ? (
                                    <CircleCheck
                                        aria-label="Complete"
                                        className="size-4 shrink-0 text-scholarly-teal-dark"
                                    />
                                ) : (
                                    <Circle
                                        aria-label="Not complete"
                                        className="size-4 shrink-0 text-scholarly-border-strong"
                                    />
                                )}
                            </button>
                        </div>
                    )}
                </SortableList>
            </div>
            <div className="mt-2 @3xl:space-y-1">
                <DropdownMenu>
                    <DropdownMenuTrigger
                        disabled={available.length === 0}
                        className="inline-flex h-10 w-full items-center gap-2 rounded-lg px-2.5 text-sm font-bold text-scholarly-blue transition hover:bg-scholarly-blue-white disabled:opacity-50"
                    >
                        <Plus className="size-4" /> Add a section
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-64">
                        {available.map((type) => (
                            <DropdownMenuItem
                                key={type.value}
                                onSelect={() => onAdd(type)}
                                className="py-2"
                            >
                                {type.value === 'narrative'
                                    ? 'New section'
                                    : type.title}
                            </DropdownMenuItem>
                        ))}
                    </DropdownMenuContent>
                </DropdownMenu>
                <div className="hidden space-y-1 border-t border-scholarly-border-soft pt-2 @3xl:block">
                    <FixedItem
                        icon={Palette}
                        label="Template and style"
                        view="design"
                        current={view}
                        onView={onView}
                    />
                    <FixedItem
                        icon={Briefcase}
                        label="Applications"
                        view="applications"
                        current={view}
                        onView={onView}
                    />
                </div>
            </div>
        </nav>
    );
}
