import type { PDFPageProxy } from 'pdfjs-dist';
import { useEffect, useState } from 'react';

import { openPdf } from '@/lib/builder/pdf-pages';
import type { PrintableDocument } from '@/types/builder';

type Pdf = { pages: PDFPageProxy[]; missing: string[]; close: () => void };

/**
 * Keep the pages of a document up to date while it changes.
 *
 * The previous pages stay until the new ones are ready, so nothing flickers.
 * Without a source, because the preview is out of sight, nothing is drawn.
 */
export function usePdf(source: PrintableDocument | null, delay = 0) {
    const [pdf, setPdf] = useState<Pdf | null>(null);
    const [failed, setFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (source === null) {
            return;
        }

        let isWanted = true;
        const timer = window.setTimeout(async () => {
            try {
                const opened = await openPdf(source, () => isWanted);

                if (opened === null) {
                    return;
                }

                const { document, missing } = opened;
                const pages = await Promise.all(
                    Array.from({ length: document.numPages }, (_, index) =>
                        document.getPage(index + 1),
                    ),
                );
                const close = () => void document.loadingTask.destroy();

                if (isWanted) {
                    setPdf({ pages, missing, close });
                    setFailed(false);
                } else {
                    close();
                }
            } catch (error) {
                console.warn('The document could not be drawn.', error);

                if (isWanted) {
                    setFailed(true);
                }
            }
        }, delay);

        return () => {
            isWanted = false;
            window.clearTimeout(timer);
        };
    }, [source, delay, attempt]);

    useEffect(() => () => pdf?.close(), [pdf]);

    return {
        pages: pdf?.pages ?? [],
        missing: pdf?.missing ?? [],
        failed,
        retry: () => setAttempt((current) => current + 1),
    };
}
