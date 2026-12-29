import { Head, Link, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';

import BuilderHeader from '@/layouts/builder/builder-header';
import CreateDocumentDialog from '@/layouts/builder/create-document-dialog';
import DocumentCard from '@/layouts/builder/document-card';
import TemplatePicker from '@/layouts/builder/template-picker';
import { sampleDocument } from '@/lib/builder/sample';
import type {
    BuilderLibraryProps,
    BuilderTemplate,
    PrintableDocument,
} from '@/types/builder';

/** Every CV or statement a student has, and the templates to start from. */
export default function CvSopBuilder({
    mode,
    documents,
    templates,
    applications,
}: BuilderLibraryProps) {
    const [chosen, setChosen] = useState<BuilderTemplate | null>(null);
    const kind = mode === 'cv' ? 'CV' : 'statement';
    const recommended =
        templates.find((template) => template.recommended) ?? templates[0];
    // Kept between renders, as a new page would be drawn again.
    const examples = useMemo(
        () =>
            new Map<number, PrintableDocument>(
                templates.map((template) => [
                    template.id,
                    sampleDocument(mode, template.design, template.sectionKeys),
                ]),
            ),
        [mode, templates],
    );
    const uncovered = applications.filter(
        (application) =>
            !application.documents.some((document) => document.type === mode),
    );

    return (
        <>
            <Head title="CV & SOP Builder" />
            <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6 lg:p-8">
                <div className="mx-auto max-w-7xl space-y-8">
                    <BuilderHeader
                        mode={mode}
                        onSwitch={(next) =>
                            router.visit(`/cv-sop-builder?type=${next}`)
                        }
                    />
                    <section aria-labelledby="your-documents">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                            <h2
                                id="your-documents"
                                className="font-display text-2xl"
                            >
                                {mode === 'cv' ? 'Your CVs' : 'Your statements'}
                            </h2>
                            {recommended && (
                                <button
                                    type="button"
                                    onClick={() => setChosen(recommended)}
                                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-scholarly-blue px-5 text-sm font-bold text-white transition hover:bg-scholarly-blue-hover"
                                >
                                    <Plus className="size-4" /> New {kind}
                                </button>
                            )}
                        </div>
                        {documents.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-scholarly-border-strong bg-scholarly-surface p-8 text-center sm:p-12">
                                <h3 className="font-display text-xl">
                                    {mode === 'cv'
                                        ? 'Write your first CV'
                                        : 'Write your first statement'}
                                </h3>
                                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-scholarly-slate">
                                    {mode === 'cv'
                                        ? 'It can start with the education and contact details already in your profile. Choose a template below to begin.'
                                        : 'Guided sections help you plan it, and it prints as one flowing text. Choose a style below to begin.'}
                                </p>
                            </div>
                        ) : (
                            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                                {documents.map((document) => (
                                    <DocumentCard
                                        key={document.id}
                                        document={document}
                                    />
                                ))}
                            </div>
                        )}
                        <p className="mt-4 text-sm text-scholarly-slate">
                            {applications.length === 0 ? (
                                <>
                                    You have no applications to attach a {kind}{' '}
                                    to yet.{' '}
                                    <Link
                                        href="/scholarships"
                                        className="font-bold text-scholarly-blue underline"
                                    >
                                        Browse scholarships
                                    </Link>
                                </>
                            ) : (
                                uncovered.length > 0 && (
                                    <>
                                        No {kind} from the builder yet on:{' '}
                                        {uncovered
                                            .slice(0, 3)
                                            .map(({ title }) => title)
                                            .join(', ')}
                                        {uncovered.length > 3 &&
                                            ` and ${uncovered.length - 3} more`}
                                        . Open a {kind} and choose Applications
                                        to attach it.
                                    </>
                                )
                            )}
                        </p>
                    </section>
                    <section aria-labelledby="templates">
                        <h2 id="templates" className="font-display text-2xl">
                            Start from a template
                        </h2>
                        <p className="mt-1 mb-4 text-sm text-scholarly-slate">
                            Shown with example content.
                        </p>
                        <TemplatePicker
                            templates={templates}
                            selectedId={null}
                            onSelect={setChosen}
                            preview={(template) =>
                                examples.get(template.id) as PrintableDocument
                            }
                            className="grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4"
                        />
                    </section>
                </div>
            </div>
            <CreateDocumentDialog
                mode={mode}
                templates={templates}
                template={chosen}
                onClose={() => setChosen(null)}
            />
        </>
    );
}
