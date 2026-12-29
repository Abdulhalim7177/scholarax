import { Font } from '@react-pdf/renderer';

import garamondBold from '../../../../fonts/builder/EBGaramond-Bold.woff?url';
import garamondItalic from '../../../../fonts/builder/EBGaramond-Italic.woff?url';
import garamond from '../../../../fonts/builder/EBGaramond-Regular.woff?url';
import interBold from '../../../../fonts/builder/Inter-Bold.woff?url';
import interItalic from '../../../../fonts/builder/Inter-Italic.woff?url';
import inter from '../../../../fonts/builder/Inter-Regular.woff?url';
import sansBold from '../../../../fonts/builder/NotoSans-Bold.woff?url';
import sansItalic from '../../../../fonts/builder/NotoSans-Italic.woff?url';
import sans from '../../../../fonts/builder/NotoSans-Regular.woff?url';
import serifBold from '../../../../fonts/builder/NotoSerif-Bold.woff?url';
import serifItalic from '../../../../fonts/builder/NotoSerif-Italic.woff?url';
import serif from '../../../../fonts/builder/NotoSerif-Regular.woff?url';
import { missingFrom } from '@/lib/builder/font-coverage';
import type { FontName } from '@/types/builder';

const files: Record<FontName, [string, string, string]> = {
    'eb-garamond': [garamond, garamondBold, garamondItalic],
    'noto-serif': [serif, serifBold, serifItalic],
    inter: [inter, interBold, interItalic],
    'noto-sans': [sans, sansBold, sansItalic],
};

/** Tried in this order for characters the chosen font does not have. */
const fallbacks: FontName[] = ['noto-sans', 'inter'];

/**
 * Say where a word may continue on the next line. Only web addresses and words
 * too long for any line are ever broken, and never with a hyphen, which would
 * look like part of the address.
 */
function breakWord(word: string) {
    const limit = /^\p{L}*$/u.test(word) ? 30 : 16;

    return word.length < limit
        ? [word]
        : (word.match(/.{1,4}/gsu) ?? [word]).map((string) => ({
              string,
              hyphen: null,
          }));
}

let registered = false;

/** Tell the PDF library where the fonts are. They load when first used. */
export function registerFonts(): void {
    if (registered) {
        return;
    }

    registered = true;

    for (const [family, [regular, bold, italic]] of Object.entries(files)) {
        Font.register({
            family,
            fonts: [
                { src: regular },
                { src: bold, fontWeight: 700 },
                { src: italic, fontStyle: 'italic' },
            ],
        });
    }

    Font.registerHyphenationCallback(breakWord);
}

/**
 * Choose the fonts for a text, adding others only for characters that need
 * them, and list the characters that no font can draw.
 */
export function fontsFor(
    font: FontName,
    text: string,
): { families: FontName[]; missing: string[] } {
    const families = [font];
    let missing = missingFrom(font, text);

    for (const fallback of fallbacks) {
        const left = missing.length
            ? missingFrom(fallback, missing.join(''))
            : missing;

        if (left.length < missing.length) {
            families.push(fallback);
            missing = left;
        }
    }

    return { families, missing };
}
