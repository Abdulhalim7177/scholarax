import type { DocumentDesign, DocumentStyle } from '@/types/builder';

/** Combine a design's own styling with what the student changed. */
export function resolveStyle(
    design: DocumentDesign,
    settings: Partial<DocumentStyle>,
): DocumentStyle {
    const style = { ...design.defaults };

    for (const [name, value] of Object.entries(settings)) {
        if (value !== null && value !== undefined) {
            Object.assign(style, { [name]: value });
        }
    }

    return {
        ...style,
        // A choice made for another design is kept, but has no effect here.
        columns: design.supportsColumns ? style.columns : 1,
        showHeadings: design.supportsHeadings && style.showHeadings,
    };
}

/** Whether a colour has the WCAG contrast of 4.5 to 1 against white paper. */
export function isReadable(color: string): boolean {
    const channels = [1, 3, 5].map((start) => {
        const channel = parseInt(color.slice(start, start + 2), 16) / 255;

        return channel <= 0.04045
            ? channel / 12.92
            : ((channel + 0.055) / 1.055) ** 2.4;
    });
    const luminance =
        0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];

    return 1.05 / (luminance + 0.05) >= 4.5;
}
