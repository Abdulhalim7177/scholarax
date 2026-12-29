import { Link, router } from '@inertiajs/react';
import { ArrowLeft, Download, Eye, Save } from 'lucide-react';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

import { confirmAction } from '@/components/confirm-dialog';
import { useDocumentDraft } from '@/hooks/use-document-draft';
import { textOf } from '@/lib/builder/fields';
import { downloadPdf } from '@/lib/builder/pdf-pages';
import { printableOf } from '@/lib/builder/printable';
import { applyJoinedEdit, joinSections } from '@/lib/builder/text';
import type {
    BuilderEditorProps,
    BuilderMode,
    BuilderProgress,
    SectionType,
} from '@/types/builder';
import ApplicationsPanel from './applications-panel';
import BuilderHeader from './builder-header';
import DesignEditor from './design-editor';
import FieldInput, { controlClass, fieldId } from './field-input';
import PdfPreview from './pdf-preview';
import PhotoField from './photo-field';
import ProgressStrip from './progress-strip';
import SaveStatus from './save-status';
import SectionEditor from './section-editor';
import SectionNav from './section-nav';
import TextEditor from './text-editor';
import WordCount from './word-count';

/** The part of the document being edited, and the control to start in. */
type View = { name: string; entry: string | null; focus: string | null };

const toolClass =
    'inline-flex h-10 items-center gap-2 rounded-xl border border-scholarly-border bg-scholarly-surface px-3.5 text-sm font-bold text-scholarly-blue transition hover:border-scholarly-blue disabled:opacity-60';

/** Everything needed to write one document, from its text to its pages. */
export default function DocumentWorkspace({
    document,
    templates,
    applications,
    otherDocumentId,
    detailFields,
    sectionTypes,
    styleOptions,
}: BuilderEditorProps) {
    const mode = document.type;
    const { draft, saveState, edit, editSection, save, resolveConflict } =
        useDocumentDraft(document);
    const [view, setView] = useState<View>({
        name: 'details',
        entry: null,
        focus: null,
    });
    const [showPages, setShowPages] = useState(false);
    const [downloading, setDownloading] = useState(false);
    const [photoUrl, setPhotoUrl] = useState(document.photoUrl);

    const printable = useMemo(
        () => printableOf(document, draft, templates, photoUrl),
        [document, draft, templates, photoUrl],
    );
    // Typing stays smooth while the preview catches up.
    const previewed = useDeferredValue(printable);

    const section = draft.sections.find(({ key }) => key === view.name);
    const type = sectionTypes.find(({ value }) => value === section?.type);
    const statement = joinSections(
        draft.sections.filter(({ isVisible }) => isVisible),
    );
    const used = draft.sections.map((item) => item.type);
    const available =
        draft.sections.length >= 30
            ? []
            : sectionTypes.filter(
                  ({ value }) =>
                      ['custom', 'narrative'].includes(value) ||
                      !used.includes(value),
              );

    useEffect(() => {
        if (view.focus !== null) {
            const control = window.document.getElementById(view.focus);
            control?.focus();
            control?.scrollIntoView({ block: 'center' });
        }
    }, [view]);

    const open = (name: string) => setView({ name, entry: null, focus: null });

    const act = ({
        section: target,
        field,
        entry,
    }: BuilderProgress['nextAction']) => {
        setShowPages(false);

        if (target === null) {
            open('applications');
        } else {
            setView({
                name: target,
                entry,
                focus: fieldId(entry ?? target, field ?? 'content'),
            });
        }
    };

    const addSection = (added: SectionType) => {
        const repeats = ['custom', 'narrative'].includes(added.value);
        const key = repeats
            ? `${added.value}-${crypto.randomUUID().slice(0, 8)}`
            : added.value;
        edit((current) => ({
            ...current,
            sections: [
                ...current.sections,
                {
                    key,
                    type: added.value,
                    title: repeats ? 'New section' : added.title,
                    content: '',
                    entries: [],
                    isVisible: true,
                },
            ],
        }));
        open(key);
    };

    /** Save, then go. If that fails, let the student decide. */
    const leaveFor = async (url: string) => {
        if (
            (await save()) ||
            (await confirmAction({
                title: 'Leave with unsaved changes?',
                description:
                    'Your last changes could not be saved. They are kept in this browser and will be here when you open this document again.',
                confirmLabel: 'Leave',
            }))
        ) {
            router.visit(url);
        }
    };

    const switchMode = (next: BuilderMode) =>
        void leaveFor(
            otherDocumentId === null
                ? `/cv-sop-builder?type=${next}`
                : `/cv-sop-builder/documents/${otherDocumentId}`,
        );

    const download = async () => {
        setDownloading(true);
        const isSaved = await save();

        try {
            await downloadPdf(printable);

            if (!isSaved) {
                toast.warning(
                    'Downloaded, but your last changes are not saved yet.',
                );
            }
        } catch {
            toast.error('The PDF could not be made. Try again.');
        }

        setDownloading(false);
    };

    const setDetail = (name: string, value: unknown) =>
        edit((current) => ({
            ...current,
            details: {
                ...current.details,
                [name]: value,
            } as typeof current.details,
        }));

    const headings: Record<string, string> = {
        details: mode === 'cv' ? 'Personal information' : 'Statement details',
        whole: 'Whole statement',
        order: 'Reorder sections',
        design: 'Template and style',
        applications: 'Applications',
    };

    return (
        <div className="space-y-5">
            <BuilderHeader
                mode={mode}
                onSwitch={switchMode}
                back={
                    <button
                        type="button"
                        onClick={() =>
                            void leaveFor(`/cv-sop-builder?type=${mode}`)
                        }
                        className="inline-flex items-center gap-2 text-sm font-bold text-scholarly-blue"
                    >
                        <ArrowLeft className="size-4" />{' '}
                        {mode === 'cv' ? 'All CVs' : 'All statements'}
                    </button>
                }
            />
            <ProgressStrip progress={saveState.progress} onAct={act} />
            <div className="@container">
                <div className="z-20 -mx-1 flex flex-wrap items-center gap-x-3 gap-y-2 bg-scholarly-blue-white px-1 py-3 @3xl:sticky @3xl:top-0">
                    <div className="min-w-0 flex-1 basis-56">
                        <input
                            aria-label="Document name"
                            value={draft.title}
                            maxLength={120}
                            onChange={(event) =>
                                edit((current) => ({
                                    ...current,
                                    title: event.target.value,
                                }))
                            }
                            className="w-full rounded-lg border border-transparent bg-transparent px-2 py-1 font-display text-xl outline-none hover:border-scholarly-border focus:border-scholarly-blue focus:bg-scholarly-surface"
                        />
                        <div className="px-2">
                            <SaveStatus state={saveState} />
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            aria-pressed={showPages}
                            onClick={() => {
                                void save();
                                setShowPages(!showPages);
                            }}
                            className={`${toolClass} @5xl:hidden`}
                        >
                            <Eye className="size-4" />
                            {showPages ? 'Back to editing' : 'Preview'}
                        </button>
                        <button
                            type="button"
                            onClick={() =>
                                void leaveFor(
                                    `/cv-sop-builder/documents/${document.id}/preview`,
                                )
                            }
                            className={`${toolClass} @max-5xl:hidden`}
                        >
                            <Eye className="size-4" /> Preview
                        </button>
                        <button
                            type="button"
                            disabled={saveState.status === 'saving'}
                            onClick={() => void save(true)}
                            className={toolClass}
                        >
                            <Save className="size-4" /> Save draft
                        </button>
                        <button
                            type="button"
                            disabled={downloading}
                            onClick={() => void download()}
                            className="inline-flex h-10 items-center gap-2 rounded-xl bg-scholarly-blue px-4 text-sm font-bold text-white transition hover:bg-scholarly-blue-hover disabled:opacity-60"
                        >
                            <Download className="size-4" />
                            {downloading ? 'Preparing…' : 'Download PDF'}
                        </button>
                    </div>
                </div>
                {saveState.status === 'error' && (
                    <div
                        role="alert"
                        className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-scholarly-coral-soft px-4 py-3 text-sm text-scholarly-coral-dark"
                    >
                        <p>
                            {saveState.message} Your changes are kept in this
                            browser.
                        </p>
                        <button
                            type="button"
                            onClick={() => void save()}
                            className="font-bold underline"
                        >
                            Try again
                        </button>
                    </div>
                )}
                {saveState.status === 'conflict' && (
                    <div
                        role="alert"
                        className="mb-4 rounded-xl bg-scholarly-gold-soft px-4 py-3 text-sm"
                    >
                        <p>
                            This document was changed in another tab or on
                            another device, so saving is paused. Which version
                            do you want?
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={() => resolveConflict('mine')}
                                className={toolClass}
                            >
                                Keep what is on this screen
                            </button>
                            <button
                                type="button"
                                onClick={() => resolveConflict('theirs')}
                                className={toolClass}
                            >
                                Use the other version
                            </button>
                        </div>
                    </div>
                )}
                <div className="grid items-start gap-5 @3xl:grid-cols-[13.5rem_minmax(0,1fr)] @5xl:grid-cols-[13.5rem_minmax(0,1fr)_minmax(0,1fr)]">
                    <div
                        className={`@3xl:sticky @3xl:top-24 @3xl:max-h-[calc(100dvh-7rem)] @3xl:overflow-y-auto ${showPages ? 'hidden @3xl:block' : ''}`}
                    >
                        <SectionNav
                            mode={mode}
                            sections={draft.sections}
                            completed={saveState.progress.sections}
                            view={view.name}
                            onView={(name) => {
                                setShowPages(false);
                                open(name);
                            }}
                            onReorder={(sections) =>
                                edit((current) => ({ ...current, sections }))
                            }
                            available={available}
                            onAdd={addSection}
                        />
                    </div>
                    <section
                        aria-labelledby="builder-part"
                        className={`min-w-0 rounded-2xl border border-scholarly-border bg-scholarly-surface p-4 sm:p-6 ${showPages ? 'hidden @5xl:block' : ''} ${view.name === 'order' ? 'hidden @3xl:block' : ''}`}
                    >
                        <h2
                            id="builder-part"
                            className="mb-4 font-display text-2xl break-words"
                        >
                            {section
                                ? section.title || 'Untitled section'
                                : (headings[view.name] ?? headings.details)}
                        </h2>
                        {section && type ? (
                            <SectionEditor
                                // Remounts so a shortcut opens the right entry.
                                key={`${section.key}-${view.entry}`}
                                section={section}
                                type={type}
                                initialEntry={view.entry}
                                onChange={(change) =>
                                    editSection(section.key, change)
                                }
                                onRemove={() => {
                                    edit((current) => ({
                                        ...current,
                                        sections: current.sections.filter(
                                            ({ key }) => key !== section.key,
                                        ),
                                    }));
                                    open('details');
                                }}
                            />
                        ) : view.name === 'design' ? (
                            <DesignEditor
                                draft={draft}
                                printable={previewed}
                                hasContent={
                                    saveState.progress.completedSections > 1
                                }
                                templates={templates}
                                options={styleOptions}
                                onChange={(change) =>
                                    edit((current) => ({
                                        ...current,
                                        ...change,
                                    }))
                                }
                            />
                        ) : view.name === 'applications' ? (
                            <ApplicationsPanel
                                documentId={document.id}
                                mode={mode}
                                applications={applications}
                                beforeVisit={save}
                            />
                        ) : view.name === 'whole' ? (
                            <TextEditor
                                id={fieldId('whole', 'content')}
                                label="Your statement as one text"
                                value={joinSections(draft.sections)}
                                tall
                                onChange={(text) =>
                                    edit((current) => ({
                                        ...current,
                                        sections: applyJoinedEdit(
                                            current.sections,
                                            text,
                                        ),
                                    }))
                                }
                            />
                        ) : view.name === 'order' ? (
                            <p className="text-sm text-scholarly-slate">
                                Drag the sections in the list to change their
                                order.
                            </p>
                        ) : (
                            <div className="space-y-5">
                                {mode === 'cv' && (
                                    <>
                                        <label className="block">
                                            <span className="text-xs font-bold text-scholarly-slate">
                                                Full name
                                            </span>
                                            <input
                                                value={document.ownerName}
                                                readOnly
                                                className={`${controlClass} mt-1.5 h-11 opacity-75`}
                                            />
                                            <span className="mt-1 block text-xs text-scholarly-slate">
                                                This comes from your account.{' '}
                                                <Link
                                                    href="/settings/profile"
                                                    className="font-bold text-scholarly-blue underline"
                                                >
                                                    Change your name
                                                </Link>
                                            </span>
                                        </label>
                                        <PhotoField
                                            documentId={document.id}
                                            photoUrl={photoUrl}
                                            onPhoto={setPhotoUrl}
                                            isShown={
                                                draft.details.show_photo !==
                                                false
                                            }
                                            onShown={(isShown) =>
                                                setDetail('show_photo', isShown)
                                            }
                                        />
                                    </>
                                )}
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    {detailFields.map((field) => (
                                        <FieldInput
                                            key={field.name}
                                            field={field}
                                            scope="details"
                                            values={draft.details}
                                            onChange={(value) =>
                                                setDetail(field.name, value)
                                            }
                                        />
                                    ))}
                                </div>
                            </div>
                        )}
                        {mode === 'sop' &&
                            (view.name === 'whole' ||
                                view.name === 'details' ||
                                section) && (
                                <div className="mt-5">
                                    <WordCount
                                        text={statement}
                                        limit={Number(
                                            textOf(draft.details.word_limit),
                                        )}
                                    />
                                </div>
                            )}
                        {(section || view.name === 'whole') && (
                            <p className="mt-5 text-sm text-scholarly-slate">
                                Want another pair of eyes?{' '}
                                <Link
                                    href="/mentors"
                                    className="font-bold text-scholarly-blue underline"
                                >
                                    Ask a mentor for feedback
                                </Link>
                            </p>
                        )}
                    </section>
                    <PdfPreview
                        source={previewed}
                        delay={350}
                        className={`h-[75dvh] @3xl:sticky @3xl:top-24 @3xl:h-[calc(100dvh-7rem)] ${showPages ? '' : 'hidden @5xl:flex'}`}
                    />
                </div>
            </div>
        </div>
    );
}
