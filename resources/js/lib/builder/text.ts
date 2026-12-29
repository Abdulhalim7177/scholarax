import type { BuilderSection } from '@/types/builder';

/** What separates two sections when a statement is shown as one text. */
const GAP = '\n\n';

export function countWords(text: string): number {
    return text.match(/\S+/g)?.length ?? 0;
}

const characters = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

/** Count characters without spaces, treating an accented letter as one. */
export function countCharacters(text: string): number {
    return [...characters.segment(text.replace(/\s/g, ''))].length;
}

/** Join the sections that have text into one statement. */
export function joinSections(sections: BuilderSection[]): string {
    return sections
        .map((section) => section.content)
        .filter((content) => content !== '')
        .join(GAP);
}

/**
 * Apply an edit made in the joined text to the sections it came from.
 *
 * An edit is the stretch between the first and last characters that differ. If
 * it reaches across sections, or breaks the gap between two, the first of them
 * takes the merged text and the others become empty. Joining the sections
 * again always gives exactly what was typed.
 */
export function applyJoinedEdit(
    sections: BuilderSection[],
    next: string,
): BuilderSection[] {
    const previous = joinSections(sections);

    if (previous === next) {
        return sections;
    }

    if (previous === '') {
        return sections.map((section, index) =>
            index === 0 ? { ...section, content: next } : section,
        );
    }

    const shortest = Math.min(previous.length, next.length);
    let start = 0;

    while (start < shortest && previous[start] === next[start]) {
        start++;
    }

    let tail = 0;

    while (
        tail < shortest - start &&
        previous[previous.length - 1 - tail] === next[next.length - 1 - tail]
    ) {
        tail++;
    }

    const end = previous.length - tail;

    // Where each section with text begins and ends in the joined text.
    const spans: Array<{ index: number; from: number; to: number }> = [];
    let position = 0;

    sections.forEach((section, index) => {
        if (section.content !== '') {
            const to = position + section.content.length;
            spans.push({ index, from: position, to });
            position = to + GAP.length;
        }
    });

    // The section being typed in, or the one before when typing in a gap.
    const first = spans.findLast((span) => span.from <= start) ?? spans[0];
    const last =
        spans.findLast(
            (span) => span.from > start && span.from - GAP.length < end,
        ) ?? first;
    const merged = next.slice(
        first.from,
        last.to + next.length - previous.length,
    );
    // A section that was emptied leaves its gap to the one after or before it.
    const heir =
        merged === ''
            ? (spans.find((span) => span.from > last.from) ??
              spans.findLast((span) => span.from < first.from))
            : undefined;

    return sections.map((section, index) => {
        if (index === first.index) {
            return { ...section, content: merged };
        }

        if (index === heir?.index) {
            return {
                ...section,
                content:
                    index > first.index
                        ? GAP + section.content
                        : section.content + GAP,
            };
        }

        return index > first.index && index <= last.index
            ? { ...section, content: '' }
            : section;
    });
}
