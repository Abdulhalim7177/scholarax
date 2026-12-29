import { ChevronDown, ChevronUp, Minus, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { usePdf } from '@/hooks/use-pdf';
import type { PrintableDocument } from '@/types/builder';
import PageCanvas from './page-canvas';

const zoomSteps = [0.5, 0.75, 1, 1.25, 1.5, 2];
const buttonClass =
    'inline-flex size-8 items-center justify-center rounded-lg text-scholarly-slate transition hover:bg-scholarly-blue-soft hover:text-scholarly-blue disabled:opacity-40 disabled:hover:bg-transparent';

type Props = {
    source: PrintableDocument;
    /** How long to wait after a change before drawing again. */
    delay?: number;
    className?: string;
};

/** The finished A4 pages, drawn from the same PDF the student downloads. */
export default function PdfPreview({
    source,
    delay = 0,
    className = '',
}: Props) {
    const scroller = useRef<HTMLDivElement>(null);
    const [available, setAvailable] = useState(0);
    const { pages, missing, failed, retry } = usePdf(
        available > 0 ? source : null,
        delay,
    );
    const [zoom, setZoom] = useState(2);
    const [current, setCurrent] = useState(1);
    const pageNumber = Math.min(current, Math.max(pages.length, 1));

    useEffect(() => {
        const element = scroller.current;

        if (!element) {
            return;
        }

        const observer = new ResizeObserver(([entry]) =>
            setAvailable(Math.floor(entry.contentRect.width)),
        );
        observer.observe(element);

        return () => observer.disconnect();
    }, []);

    const width = Math.round(Math.min(available, 860) * zoomSteps[zoom]);

    const goTo = (number: number) => {
        const element = scroller.current;
        const target = element?.querySelector<HTMLElement>(
            `[data-page="${number}"]`,
        );

        if (element && target) {
            element.scrollTo({ top: target.offsetTop - 16 });
            setCurrent(number);
        }
    };

    const trackPage = () => {
        const element = scroller.current;

        if (!element) {
            return;
        }

        const middle = element.scrollTop + element.clientHeight / 2;
        const seen = [
            ...element.querySelectorAll<HTMLElement>('[data-page]'),
        ].findLast((page) => page.offsetTop <= middle);
        setCurrent(Number(seen?.dataset.page ?? 1));
    };

    return (
        <section
            aria-label="Document preview"
            className={`flex min-h-0 flex-col overflow-hidden rounded-2xl border border-scholarly-border bg-scholarly-sky ${className}`}
        >
            <div className="flex items-center justify-between gap-2 border-b border-scholarly-border bg-scholarly-surface px-3 py-1.5">
                <div className="flex items-center">
                    <button
                        type="button"
                        className={buttonClass}
                        aria-label="Previous page"
                        disabled={pageNumber <= 1}
                        onClick={() => goTo(pageNumber - 1)}
                    >
                        <ChevronUp className="size-4" />
                    </button>
                    <button
                        type="button"
                        className={buttonClass}
                        aria-label="Next page"
                        disabled={pageNumber >= pages.length}
                        onClick={() => goTo(pageNumber + 1)}
                    >
                        <ChevronDown className="size-4" />
                    </button>
                    <span className="ml-1 text-xs text-scholarly-slate">
                        {pages.length > 0 &&
                            `Page ${pageNumber} of ${pages.length}`}
                    </span>
                </div>
                <div className="flex items-center">
                    <button
                        type="button"
                        className={buttonClass}
                        aria-label="Zoom out"
                        disabled={zoom === 0}
                        onClick={() => setZoom(zoom - 1)}
                    >
                        <Minus className="size-4" />
                    </button>
                    <span className="w-11 text-center text-xs text-scholarly-slate">
                        {zoomSteps[zoom] * 100}%
                    </span>
                    <button
                        type="button"
                        className={buttonClass}
                        aria-label="Zoom in"
                        disabled={zoom === zoomSteps.length - 1}
                        onClick={() => setZoom(zoom + 1)}
                    >
                        <Plus className="size-4" />
                    </button>
                </div>
            </div>
            {missing.length > 0 && (
                <p
                    role="status"
                    className="border-b border-scholarly-border bg-scholarly-gold-soft px-4 py-2 text-xs leading-5 text-scholarly-gold-dark"
                >
                    These characters cannot be printed and will be missing:{' '}
                    {missing.slice(0, 12).join(' ')}
                </p>
            )}
            {failed && (
                <div
                    role="alert"
                    className="flex flex-wrap items-center justify-between gap-2 border-b border-scholarly-border bg-scholarly-coral-soft px-4 py-2 text-xs text-scholarly-coral-dark"
                >
                    The preview could not be updated.
                    <button
                        type="button"
                        onClick={retry}
                        className="font-bold underline"
                    >
                        Try again
                    </button>
                </div>
            )}
            <div
                ref={scroller}
                onScroll={trackPage}
                // Focusable, so that the keyboard can scroll it.
                tabIndex={0}
                aria-label="Pages"
                role="region"
                className="relative min-h-0 flex-1 overflow-auto p-4 outline-none focus-visible:ring-2 focus-visible:ring-scholarly-blue focus-visible:ring-inset"
            >
                {pages.length === 0 && !failed && (
                    <div
                        role="status"
                        className="mx-auto flex aspect-[210/297] w-full max-w-[860px] items-center justify-center bg-white text-sm text-scholarly-slate"
                    >
                        Preparing your pages…
                    </div>
                )}
                {width > 0 && (
                    <div className="flex w-fit min-w-full flex-col items-center gap-4">
                        {pages.map((page, index) => (
                            <div key={index} data-page={index + 1}>
                                <PageCanvas
                                    page={page}
                                    width={width}
                                    label={`Page ${index + 1} of ${pages.length}`}
                                />
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}
