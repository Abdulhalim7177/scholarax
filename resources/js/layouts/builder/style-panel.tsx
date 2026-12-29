import { RotateCcw } from 'lucide-react';
import { useState } from 'react';

import { isReadable, resolveStyle } from '@/lib/builder/style';
import type {
    BuilderOption,
    DocumentDesign,
    DocumentStyle,
    StyleOptions,
} from '@/types/builder';
import { controlClass } from './field-input';

const accents = [
    { name: 'Blue', value: '#1d4e9e' },
    { name: 'Green', value: '#0f6b5c' },
    { name: 'Red', value: '#a03a28' },
    { name: 'Bronze', value: '#7a5200' },
    { name: 'Purple', value: '#5b3a8e' },
    { name: 'Black', value: '#1f2933' },
];

const spacings: BuilderOption[] = [
    { value: '1.2', label: 'Tight' },
    { value: '1.35', label: 'Normal' },
    { value: '1.5', label: 'Relaxed' },
    { value: '2', label: 'Double' },
];

type Props = {
    design: DocumentDesign;
    settings: Partial<DocumentStyle>;
    options: StyleOptions;
    onChange: (settings: Partial<DocumentStyle>) => void;
};

function Choice({
    label,
    value,
    options,
    onChange,
}: {
    label: string;
    value: string;
    options: BuilderOption[];
    onChange: (value: string) => void;
}) {
    return (
        <label className="block">
            <span className="text-xs font-bold text-scholarly-slate">
                {label}
            </span>
            <select
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className={`${controlClass} mt-1.5 h-11`}
            >
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
        </label>
    );
}

function ColorChoice({
    label,
    value,
    onChange,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
}) {
    const [refused, setRefused] = useState(false);

    return (
        <div>
            <label className="flex items-center gap-3">
                <input
                    type="color"
                    value={value}
                    onChange={(event) => {
                        const readable = isReadable(event.target.value);
                        setRefused(!readable);

                        if (readable) {
                            onChange(event.target.value);
                        }
                    }}
                    className="h-11 w-14 cursor-pointer rounded-lg border border-scholarly-border bg-scholarly-surface p-1"
                />
                <span className="text-xs font-bold text-scholarly-slate">
                    {label}
                </span>
            </label>
            {refused && (
                <p
                    role="alert"
                    className="mt-1 text-xs text-scholarly-coral-dark"
                >
                    That colour is too light to read on paper. Choose a darker
                    one.
                </p>
            )}
        </div>
    );
}

/** Changes to how a template looks. None of them can make it unreadable. */
export default function StylePanel({
    design,
    settings,
    options,
    onChange,
}: Props) {
    const style = resolveStyle(design, settings);
    const set = (change: Partial<DocumentStyle>) =>
        onChange({ ...settings, ...change });
    const spacing = String(style.lineSpacing);
    const spacingOptions = spacings.some(({ value }) => value === spacing)
        ? spacings
        : [{ value: spacing, label: 'Template default' }, ...spacings];

    return (
        <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Choice
                    label="Font"
                    value={style.font}
                    options={options.fonts}
                    onChange={(font) =>
                        set({ font: font as DocumentStyle['font'] })
                    }
                />
                <label className="block">
                    <span className="text-xs font-bold text-scholarly-slate">
                        Text size: {style.fontSize} pt
                    </span>
                    <input
                        type="range"
                        min={options.minFontSize}
                        max={options.maxFontSize}
                        step={0.5}
                        value={style.fontSize}
                        onChange={(event) =>
                            set({ fontSize: Number(event.target.value) })
                        }
                        className="mt-4 block w-full accent-scholarly-blue"
                    />
                </label>
                <Choice
                    label="Heading style"
                    value={style.headingStyle}
                    options={options.headingStyles}
                    onChange={(value) =>
                        set({
                            headingStyle:
                                value as DocumentStyle['headingStyle'],
                        })
                    }
                />
                <Choice
                    label="Page margins"
                    value={style.margins}
                    options={options.margins}
                    onChange={(value) =>
                        set({ margins: value as DocumentStyle['margins'] })
                    }
                />
                <Choice
                    label="Line spacing"
                    value={spacing}
                    options={spacingOptions}
                    onChange={(value) => set({ lineSpacing: Number(value) })}
                />
                {design.supportsColumns && (
                    <Choice
                        label="Page layout"
                        value={String(style.columns)}
                        options={[
                            { value: '1', label: 'One column' },
                            { value: '2', label: 'Two columns' },
                        ]}
                        onChange={(value) => set({ columns: Number(value) })}
                    />
                )}
            </div>
            {design.supportsHeadings && (
                <label className="flex items-center gap-2 text-sm">
                    <input
                        type="checkbox"
                        checked={style.showHeadings}
                        onChange={(event) =>
                            set({ showHeadings: event.target.checked })
                        }
                        className="size-4 accent-scholarly-blue"
                    />
                    Print the section headings
                </label>
            )}
            <fieldset>
                <legend className="text-xs font-bold text-scholarly-slate">
                    Accent colour
                </legend>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                    {accents.map((accent) => (
                        <button
                            key={accent.value}
                            type="button"
                            aria-label={accent.name}
                            title={accent.name}
                            aria-pressed={style.accentColor === accent.value}
                            onClick={() => set({ accentColor: accent.value })}
                            className="size-9 rounded-full ring-scholarly-blue ring-offset-2 ring-offset-scholarly-surface aria-pressed:ring-2"
                            style={{ backgroundColor: accent.value }}
                        />
                    ))}
                </div>
                <div className="mt-4 flex flex-wrap gap-x-8 gap-y-3">
                    <ColorChoice
                        label="Another accent colour"
                        value={style.accentColor}
                        onChange={(accentColor) => set({ accentColor })}
                    />
                    <ColorChoice
                        label="Text colour"
                        value={style.textColor}
                        onChange={(textColor) => set({ textColor })}
                    />
                </div>
            </fieldset>
            <button
                type="button"
                disabled={Object.keys(settings).length === 0}
                onClick={() => onChange({})}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-scholarly-border px-4 text-sm font-bold text-scholarly-blue transition hover:border-scholarly-blue disabled:opacity-50"
            >
                <RotateCcw className="size-4" /> Restore original styling
            </button>
        </div>
    );
}
