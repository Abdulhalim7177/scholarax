import { pdf } from '@react-pdf/renderer';

import { resolveStyle } from '@/lib/builder/style';
import type { PrintableDocument } from '@/types/builder';
import { themeOf } from './blocks';
import CvDocument from './cv-document';
import { fontsFor, registerFonts } from './fonts';
import SopDocument from './sop-document';

export type RenderedPdf = {
    file: Blob;
    /** Characters no available font can draw. */
    missing: string[];
};

const photos = new Map<string, Promise<string | null>>();

/** Load a photograph once and keep it, as every preview needs it again. */
function loadPhoto(url: string): Promise<string | null> {
    let photo = photos.get(url);

    if (!photo) {
        photo = fetch(url)
            .then(async (response) =>
                response.ok
                    ? new Promise<string>((resolve, reject) => {
                          const reader = new FileReader();
                          reader.onload = () =>
                              resolve(reader.result as string);
                          reader.onerror = () => reject(reader.error);
                          void response.blob().then((blob) => {
                              reader.readAsDataURL(blob);
                          });
                      })
                    : null,
            )
            .catch(() => null);
        photos.set(url, photo);
    }

    return photo;
}

/** Gather every character that will be printed. */
function printedText(source: PrintableDocument): string {
    return JSON.stringify([
        source.ownerName,
        Object.entries(source.details).filter(
            ([name]) =>
                name !== 'application_notes' && name !== 'research_interests',
        ),
        source.sections.filter((section) => section.isVisible),
    ]);
}

/**
 * Make the PDF of a document.
 *
 * The preview draws this same file on the screen, so what a student sees is
 * what they download.
 */
export async function renderPdf(
    source: PrintableDocument,
): Promise<RenderedPdf> {
    registerFonts();

    const style = resolveStyle(source.design, source.settings);
    const { families, missing } = fontsFor(style.font, printedText(source));
    const theme = themeOf(style, families);
    const photo =
        source.type === 'cv' &&
        source.photoUrl !== null &&
        source.details.show_photo !== false
            ? await loadPhoto(source.photoUrl)
            : null;
    const file = await pdf(
        source.type === 'cv' ? (
            <CvDocument source={source} theme={theme} photo={photo} />
        ) : (
            <SopDocument source={source} theme={theme} />
        ),
    ).toBlob();

    return { file, missing };
}
