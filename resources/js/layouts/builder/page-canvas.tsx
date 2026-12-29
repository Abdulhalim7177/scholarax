import type { PDFPageProxy } from 'pdfjs-dist';
import { useEffect, useRef, useState } from 'react';

/** Draws one page of a PDF, with its text available to screen readers. */
export default function PageCanvas({
    page,
    width,
    label,
}: {
    page: PDFPageProxy;
    width: number;
    label: string;
}) {
    const canvas = useRef<HTMLCanvasElement>(null);
    const [text, setText] = useState('');
    const size = page.getViewport({ scale: 1 });
    const height = (width / size.width) * size.height;

    useEffect(() => {
        const sharpness = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({
            scale: (width / page.getViewport({ scale: 1 }).width) * sharpness,
        });
        // Drawn out of sight first, so the old page stays until this is done.
        const draft = document.createElement('canvas');
        draft.width = Math.round(viewport.width);
        draft.height = Math.round(viewport.height);
        const task = page.render({ canvas: draft, viewport });
        let isCurrent = true;

        task.promise
            .then(() => {
                const target = canvas.current;

                if (isCurrent && target) {
                    target.width = draft.width;
                    target.height = draft.height;
                    target.getContext('2d')?.drawImage(draft, 0, 0);
                }
            })
            // Cancelled because a newer version is being drawn.
            .catch(() => undefined);
        page.getTextContent()
            .then(({ items }) => {
                if (isCurrent) {
                    setText(
                        items
                            .map((item) =>
                                'str' in item
                                    ? item.str + (item.hasEOL ? ' ' : '')
                                    : '',
                            )
                            .join(''),
                    );
                }
            })
            .catch(() => undefined);

        return () => {
            isCurrent = false;
            task.cancel();
        };
    }, [page, width]);

    return (
        <div
            role="group"
            aria-label={label}
            className="relative bg-white shadow-md ring-1 ring-black/5"
            style={{ width, height }}
        >
            <canvas ref={canvas} aria-hidden className="block size-full" />
            <p className="sr-only">{text}</p>
        </div>
    );
}
