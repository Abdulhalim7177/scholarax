import type { PDFDocumentProxy } from 'pdfjs-dist';

import type { PrintableDocument } from '@/types/builder';

export type OpenPdf = { document: PDFDocumentProxy; missing: string[] };

let worker: Worker | null = null;

/** Load the PDF libraries, which are large and only needed for previews. */
async function load() {
    const [{ renderPdf }, reader, { default: PdfWorker }] = await Promise.all([
        import('@/layouts/builder/pdf/render'),
        import('pdfjs-dist/legacy/build/pdf.mjs'),
        import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?worker'),
    ]);

    if (worker === null) {
        worker = new PdfWorker();
        reader.GlobalWorkerOptions.workerPort = worker;
    }

    return { renderPdf, reader };
}

// One at a time, so a page of template previews does not freeze the browser.
let queue: Promise<unknown> = Promise.resolve();

/** Make the PDF of a document and open it for drawing. */
export function openPdf(
    source: PrintableDocument,
    isWanted: () => boolean,
): Promise<OpenPdf | null> {
    const result = queue.then(async () => {
        if (!isWanted()) {
            return null;
        }

        const { renderPdf, reader } = await load();
        const { file, missing } = await renderPdf(source);
        const document = await reader.getDocument({
            data: new Uint8Array(await file.arrayBuffer()),
        }).promise;

        return { document, missing };
    });
    queue = result.catch(() => undefined);

    return result;
}

/** Make the PDF of a document and hand it to the browser as a download. */
export async function downloadPdf(source: PrintableDocument): Promise<void> {
    const { renderPdf } = await load();
    const { file } = await renderPdf(source);
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${
        source.title.replace(/[\\/:*?"<>|\s]+/g, ' ').trim() || 'Document'
    }.pdf`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
