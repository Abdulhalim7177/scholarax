import type {
    BuilderEntry,
    BuilderField,
    FieldValue,
    SectionType,
} from '@/types/builder';

const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
];

export function textOf(value: FieldValue): string {
    return typeof value === 'string' || typeof value === 'number'
        ? String(value).trim()
        : '';
}

/** Turn "2021-09" into "Sep 2021" and "2021" into "2021". */
export function formatMonth(value: FieldValue): string {
    const [year, month] = textOf(value).split('-');

    return month ? `${months[Number(month) - 1]} ${year}` : (year ?? '');
}

/** Describe when something took place, from whichever dates are known. */
export function formatPeriod(entry: BuilderEntry): string {
    const start = formatMonth(entry.start);
    const end = entry.current ? 'Present' : formatMonth(entry.end);

    return [start, end].filter(Boolean).join(' – ') || formatMonth(entry.date);
}

/** Give a typed address a scheme, or return null when it cannot be a link. */
export function webAddress(value: FieldValue): string | null {
    const text = textOf(value);

    if (text === '') {
        return null;
    }

    // A bare DOI such as 10.1000/182 is a common way to cite a paper.
    const address = /^10\.\d{4,}\//.test(text)
        ? `https://doi.org/${text}`
        : /^https?:\/\//i.test(text)
          ? text
          : `https://${text}`;

    try {
        const url = new URL(address);

        return /^https?:$/.test(url.protocol) && url.hostname.includes('.')
            ? url.href
            : null;
    } catch {
        return null;
    }
}

/** Shorten an address for print: no scheme, "www." or closing slash. */
export function shortAddress(value: FieldValue): string {
    return textOf(value)
        .replace(/^https?:\/\/(www\.)?/i, '')
        .replace(/\/$/, '');
}

/** Say what is wrong with a value, once it is clearly not half-typed. */
export function fieldProblem(
    field: BuilderField,
    values: Record<string, FieldValue>,
): string | null {
    const text = textOf(values[field.name]);

    if (text === '') {
        return null;
    }

    if (field.kind === 'email' && !/^\S+@\S+\.\S+$/.test(text)) {
        return 'This does not look like an email address.';
    }

    if (field.kind === 'url' && webAddress(text) === null) {
        return 'This does not look like a web address.';
    }

    if (field.name === 'end' && !values.current) {
        const start = textOf(values.start);
        const length = Math.min(start.length, text.length);

        if (start !== '' && text.slice(0, length) < start.slice(0, length)) {
            return 'The end date is before the start date.';
        }
    }

    return null;
}

/** Name an entry in the list of entries. */
export function entryHeading(
    entry: BuilderEntry,
    type: SectionType,
): { title: string; detail: string } {
    const labelled = type.fields
        .filter((field) => ['text', 'select'].includes(field.kind))
        .filter((field) => field.name !== 'field')
        .map(
            (field) =>
                field.options.find(
                    (option) => option.value === entry[field.name],
                )?.label ?? textOf(entry[field.name]),
        );
    const [title = '', detail = ''] = labelled;

    return {
        title: title || `Untitled ${type.entryName}`,
        detail: [detail, formatPeriod(entry)].filter(Boolean).join(', '),
    };
}
