import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import PageHeader from '@/components/page-header';
import PdfPreview from '@/layouts/builder/pdf-preview';
import { draftOf } from '@/lib/builder/document-saver';
import { downloadPdf } from '@/lib/builder/pdf-pages';
import { printableOf } from '@/lib/builder/printable';
import type { BuilderPreviewProps } from '@/types/builder';

const backClass =
    'inline-flex items-center gap-2 text-sm font-bold text-scholarly-blue';

export default function BuilderPreview({
    document,
    canEdit,
}: BuilderPreviewProps) {
    const [downloading, setDownloading] = useState(false);
    const printable = useMemo(
        () => printableOf(document, draftOf(document), [], document.photoUrl),
        [document],
    );

    const download = async () => {
        setDownloading(true);

        try {
            await downloadPdf(printable);
        } catch {
            toast.error('The PDF could not be made. Try again.');
        }

        setDownloading(false);
    };

    return (
        <>
            <Head title={`Preview: ${document.title}`} />
            <div className="flex h-[calc(100dvh-4rem)] min-h-[32rem] flex-col gap-4 bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6">
                <PageHeader
                    title={document.title}
                    description={
                        canEdit
                            ? 'These are the exact pages in your PDF.'
                            : `Written by ${document.ownerName}`
                    }
                    back={
                        canEdit ? (
                            <Link
                                href={`/cv-sop-builder/documents/${document.id}`}
                                className={backClass}
                            >
                                <ArrowLeft className="size-4" /> Back to editing
                            </Link>
                        ) : (
                            <button
                                type="button"
                                onClick={() => window.history.back()}
                                className={backClass}
                            >
                                <ArrowLeft className="size-4" /> Back
                            </button>
                        )
                    }
                >
                    <button
                        type="button"
                        disabled={downloading}
                        onClick={() => void download()}
                        className="inline-flex h-11 items-center gap-2 rounded-xl bg-scholarly-blue px-5 text-sm font-bold text-white transition hover:bg-scholarly-blue-hover disabled:opacity-60"
                    >
                        <Download className="size-4" />
                        {downloading ? 'Preparing…' : 'Download PDF'}
                    </button>
                </PageHeader>
                <PdfPreview source={printable} className="flex-1" />
            </div>
        </>
    );
}
