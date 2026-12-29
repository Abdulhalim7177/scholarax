import { Head } from '@inertiajs/react';

import DocumentWorkspace from '@/layouts/builder/document-workspace';
import type { BuilderEditorProps } from '@/types/builder';

export default function BuilderEditor(props: BuilderEditorProps) {
    return (
        <>
            <Head title={props.document.title} />
            <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6">
                <div className="mx-auto max-w-[100rem]">
                    {/* Another document must not inherit this one's draft. */}
                    <DocumentWorkspace key={props.document.id} {...props} />
                </div>
            </div>
        </>
    );
}
