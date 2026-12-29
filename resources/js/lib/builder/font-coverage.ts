import type { FontName } from '@/types/builder';

/**
 * The characters each font file can draw, as ranges of hexadecimal code
 * points. Read from the files in resources/fonts/builder; update both together.
 */
const coverage: Record<FontName, string> = {
    'eb-garamond':
        '20-7e a0-b1 b4-b8 ba-250 254 256 258-25c 25f 263 270 275-276 28a ' +
        '292 2b0-2b3 2b7-2bf 2c4 2c6-2d1 2d8-2de 2e0-2e3 2f7 300-33e ' +
        '340-345 351 353 357 35d 361 364 374-375 37a 37e 384-38a 38c ' +
        '38e-3a1 3a3-3cf 3d1-3d7 3dc 3f0-3f1 3f9 400-45f 462-463 46a-46b ' +
        '470 472-477 48a-4ff 1e00-1eff 200b-200d 2010-2016 2018-201a ' +
        '201c-201e 2020-2022 2024-2026 2030 2032-2037 2039-203a 2044 2071 ' +
        '207a-208e 2090-209c 20a1 20a3-20a9 20ab-20ae 20b1-20b2 20b4-20b5 ' +
        '20b8-20ba 20bc-20bd 2100-2101 2103 2105-2106 2109 210e 2112-2113 ' +
        '2116 211e-2120 2122-2123 2126-2127 212a-212b 212e 2139 214b ' +
        '2190-2193 2202 2205-2207 220f-2213 2215-2216 2219-221a 221e ' +
        '2223-2226 222b 2236 223c 2241 2248 2260 2264-2265 226a-226b ' +
        '226e-226f 22c5 22ef fb00-fb04',
    'noto-serif':
        '20-7e a0-377 37a-37f 384-38a 38c 38e-3a1 3a3-3e1 3f0-4ff 1e00-1eff ' +
        '200b-200d 2010-2027 202f-203a 2044 2070-2071 2074-208e 2090-209c ' +
        '20a0-20bf 2100-214f 2212 fb00-fb04',
    inter:
        '20-7e a0-ac ae-148 14a-1c3 1c5-254 256-27b 27e-284 286-290 292-2a4 ' +
        '2a6-304 306-30a 30c 30f 313 315 31b 323 326-328 32c 337-338 ' +
        '342-343 346-36f 374-376 37a-37f 384-38a 38c 38e-3a1 3a3-3d7 ' +
        '3dc-3dd 3f0-3f6 3f9-3fa 3fc-479 480-49d 4a0-4ff 1e00-1e9b ' +
        '1e9d-1eff 200b 2010-2027 202f-203a 2044 2070-2071 2074-208e ' +
        '2090-209c 20a0-20af 20b1-20b5 20b8-20ba 20bc-20bf 2100-2101 2103 ' +
        '2105-2106 2109 2113 2116-2117 211e-2122 2126 212a-212b 212e 2132 ' +
        '213b 214d 2190-2193 2202 2205-2206 220f 2211-2212 221a 221e 222b ' +
        '2236 2248 2260 2264-2265 2295-2298 25cf',
    'noto-sans':
        '20-7e a0-377 37a-37f 384-38a 38c 38e-3a1 3a3-3e1 3f0-4ff 1e00-1eff ' +
        '200b-200d 2010-2027 202f-203a 2044 2070-2071 2074-208e 2090-209c ' +
        '20a0-20bf 2100-214f 2212 fb00-fb04',
};

const parsed = new Map<FontName, Array<[number, number]>>();

function ranges(font: FontName): Array<[number, number]> {
    let result = parsed.get(font);

    if (!result) {
        result = coverage[font].split(' ').map((range) => {
            const [from, to = from] = range.split('-');

            return [parseInt(from, 16), parseInt(to, 16)];
        });
        parsed.set(font, result);
    }

    return result;
}

/** List the distinct characters in a text that a font cannot draw. */
export function missingFrom(font: FontName, text: string): string[] {
    const allowed = ranges(font);

    return [...new Set(text)].filter((character) => {
        const code = character.codePointAt(0) ?? 0;

        return (
            code >= 32 &&
            !allowed.some(([from, to]) => code >= from && code <= to)
        );
    });
}
