import { useId } from 'react';

import { fieldProblem, textOf } from '@/lib/builder/fields';
import type { BuilderField, FieldValue } from '@/types/builder';

export const controlClass =
    'w-full rounded-lg border border-scholarly-border bg-scholarly-blue-white px-3 text-sm text-scholarly-navy outline-none focus:border-scholarly-blue focus:ring-4 focus:ring-scholarly-blue-soft';

const monthNames = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
];
const thisYear = new Date().getFullYear();
const years = Array.from({ length: 76 }, (_, index) => thisYear + 8 - index);

type Props = {
    field: BuilderField;
    /** All values beside this one, as some fields depend on another. */
    values: Record<string, FieldValue>;
    onChange: (value: FieldValue) => void;
    /** Together with the field name, lets a shortcut find this control. */
    scope: string;
    disabled?: boolean;
};

/** Keep only a whole number the server accepts. */
function wholeNumber(text: string): string {
    const digits = text.replace(/\D/g, '').replace(/^0+/, '');

    return digits && String(Math.min(Number(digits), 20_000));
}

export function fieldId(scope: string, name: string): string {
    return `builder-${scope}-${name}`;
}

/** The right control for a field, with its label, hint and any problem. */
export default function FieldInput({
    field,
    values,
    onChange,
    scope,
    disabled = false,
}: Props) {
    const hintId = useId();
    const id = fieldId(scope, field.name);
    const value = values[field.name];
    const problem = fieldProblem(field, values);
    const hint = problem ?? field.help;
    const shared = {
        id,
        disabled,
        'aria-describedby': hint ? hintId : undefined,
        'aria-invalid': problem !== null || undefined,
    };
    const label = (
        <span className="text-xs font-bold text-scholarly-slate">
            {field.label}
            {field.required && <span className="font-normal"> (needed)</span>}
        </span>
    );

    if (field.kind === 'flag') {
        return (
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
                <input
                    {...shared}
                    type="checkbox"
                    checked={value === true}
                    onChange={(event) =>
                        onChange(event.target.checked || undefined)
                    }
                    className="size-4 accent-scholarly-blue"
                />
                {field.label}
            </label>
        );
    }

    const isLong = field.kind === 'prose' || field.kind === 'bullets';

    return (
        <div className={isLong ? 'sm:col-span-2' : ''}>
            {field.kind === 'month' ? (
                <MonthInput
                    field={field}
                    shared={shared}
                    value={textOf(value)}
                    onChange={onChange}
                />
            ) : (
                <label className="block">
                    {label}
                    {isLong ? (
                        <textarea
                            {...shared}
                            rows={field.kind === 'bullets' ? 4 : 3}
                            maxLength={5000}
                            value={typeof value === 'string' ? value : ''}
                            onChange={(event) => onChange(event.target.value)}
                            className={`${controlClass} mt-1.5 field-sizing-content min-h-20 py-2.5 leading-6`}
                        />
                    ) : field.kind === 'select' ? (
                        <select
                            {...shared}
                            value={textOf(value)}
                            onChange={(event) => onChange(event.target.value)}
                            className={`${controlClass} mt-1.5 h-11`}
                        >
                            <option value="">Choose…</option>
                            {field.options.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    ) : (
                        <input
                            {...shared}
                            type={field.kind === 'email' ? 'email' : 'text'}
                            inputMode={
                                field.kind === 'number'
                                    ? 'numeric'
                                    : field.kind === 'url'
                                      ? 'url'
                                      : undefined
                            }
                            maxLength={field.kind === 'url' ? 2048 : 255}
                            value={
                                value === null || value === undefined
                                    ? ''
                                    : String(value)
                            }
                            onChange={(event) =>
                                onChange(
                                    field.kind === 'number'
                                        ? wholeNumber(event.target.value)
                                        : event.target.value,
                                )
                            }
                            className={`${controlClass} mt-1.5 h-11`}
                        />
                    )}
                </label>
            )}
            {hint && (
                <p
                    id={hintId}
                    className={`mt-1 text-xs ${problem ? 'text-scholarly-coral-dark' : 'text-scholarly-slate'}`}
                >
                    {hint}
                </p>
            )}
        </div>
    );
}

/** A month and a year. The month may be left out, as people often forget it. */
function MonthInput({
    field,
    shared,
    value,
    onChange,
}: {
    field: BuilderField;
    shared: { id: string; disabled: boolean };
    value: string;
    onChange: (value: string) => void;
}) {
    const [year = '', month = ''] = value.split('-');
    const knownYears =
        year === '' || years.includes(Number(year))
            ? years
            : [Number(year), ...years];

    return (
        <fieldset>
            <legend className="text-xs font-bold text-scholarly-slate">
                {field.label}
            </legend>
            <div className="mt-1.5 grid grid-cols-[1.3fr_1fr] gap-2">
                <select
                    aria-label={`${field.label}, month`}
                    disabled={shared.disabled || year === ''}
                    value={month}
                    onChange={(event) =>
                        onChange(
                            event.target.value
                                ? `${year}-${event.target.value}`
                                : year,
                        )
                    }
                    className={`${controlClass} h-11 disabled:opacity-50`}
                >
                    <option value="">Month</option>
                    {monthNames.map((name, index) => (
                        <option
                            key={name}
                            value={String(index + 1).padStart(2, '0')}
                        >
                            {name}
                        </option>
                    ))}
                </select>
                <select
                    {...shared}
                    aria-label={`${field.label}, year`}
                    value={year}
                    onChange={(event) =>
                        onChange(
                            event.target.value && month
                                ? `${event.target.value}-${month}`
                                : event.target.value,
                        )
                    }
                    className={`${controlClass} h-11 disabled:opacity-50`}
                >
                    <option value="">Year</option>
                    {knownYears.map((option) => (
                        <option key={option} value={option}>
                            {option}
                        </option>
                    ))}
                </select>
            </div>
        </fieldset>
    );
}
