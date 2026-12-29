import { expect, test } from '@playwright/test';

import {
    applyJoinedEdit,
    countCharacters,
    countWords,
    joinSections,
} from '../../resources/js/lib/builder/text';
import type { BuilderSection } from '../../resources/js/types/builder';

const sections = (...contents: string[]): BuilderSection[] =>
    contents.map((content, index) => ({
        key: String(index),
        type: 'narrative',
        title: '',
        content,
        entries: [],
        isVisible: true,
    }));
const edited = (before: string[], after: string): string[] =>
    applyJoinedEdit(sections(...before), after).map(({ content }) => content);

test('an edit in the whole statement reaches the section it was made in', () => {
    const before = ['One.', '', 'Two.', 'Three.'];

    expect(edited(before, 'One more.\n\nTwo.\n\nThree.')).toEqual([
        'One more.',
        '',
        'Two.',
        'Three.',
    ]);
    expect(edited(before, 'One.\n\nTwo, changed.\n\nThree.')).toEqual([
        'One.',
        '',
        'Two, changed.',
        'Three.',
    ]);
    expect(edited(before, 'One.\n\nTwo.\n\nThree. End')).toEqual([
        'One.',
        '',
        'Two.',
        'Three. End',
    ]);
    expect(edited(before, 'One.Two.\n\nThree.')).toEqual([
        'One.Two.',
        '',
        '',
        'Three.',
    ]);
    expect(edited(before, '')).toEqual(['', '', '', '']);
    expect(edited(['', ''], 'New')).toEqual(['New', '']);
});

test('no edit to the whole statement ever loses or changes a character', () => {
    // The same sequence every time, so a failure can be repeated.
    let seed = 7;
    const random = (limit: number): number => {
        seed = (seed * 1103515245 + 12345) % 2147483648;

        return seed % limit;
    };
    let current = sections('Aa a.', '', 'Bb\n\nbb', 'aa', '');

    for (let step = 0; step < 5000; step++) {
        const text = joinSections(current);
        const from = random(text.length + 1);
        const to = Math.min(text.length, from + random(6));
        const typed = ['', 'a', '\n', '\n\n', 'b a'][random(5)];
        const next = text.slice(0, from) + typed + text.slice(to);
        current = applyJoinedEdit(current, next);
        expect(joinSections(current)).toBe(next);
    }
});

test('words and characters are counted as people expect', () => {
    expect(countWords('  Two\n\nwords ')).toBe(2);
    expect(countWords('')).toBe(0);
    expect(countCharacters('Yorùbá ọ̀ 1')).toBe(8);
});
