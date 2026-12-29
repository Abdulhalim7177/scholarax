import { Link, router } from '@inertiajs/react';
import { useState } from 'react';

import { confirmAction } from '@/components/confirm-dialog';
import type { BuilderApplication, BuilderMode } from '@/types/builder';

type Props = {
    documentId: number;
    mode: BuilderMode;
    applications: BuilderApplication[];
    /** Saves the document first, so the right version is attached. */
    beforeVisit: () => Promise<boolean>;
};

const buttonClass =
    'inline-flex h-9 items-center rounded-lg px-3 text-xs font-bold transition disabled:opacity-50';
const primaryClass = `${buttonClass} bg-scholarly-blue text-white hover:bg-scholarly-blue-hover`;
const quietClass = `${buttonClass} border border-scholarly-border text-scholarly-blue hover:border-scholarly-blue`;

/** The student's applications, and which of them use this document. */
export default function ApplicationsPanel({
    documentId,
    mode,
    applications,
    beforeVisit,
}: Props) {
    const [busy, setBusy] = useState<number | null>(null);
    const [error, setError] = useState<string | null>(null);
    const kind = mode === 'cv' ? 'CV' : 'statement';
    const url = `/cv-sop-builder/documents/${documentId}/applications`;
    const options = {
        preserveScroll: true,
        preserveState: true,
        onError: (errors: Record<string, string>) =>
            setError(Object.values(errors)[0] ?? null),
        onFinish: () => setBusy(null),
    };

    const attach = async (applicationId: number, replaces?: number) => {
        setBusy(applicationId);
        setError(null);

        if (await beforeVisit()) {
            router.post(
                url,
                { application_id: applicationId, replaces },
                options,
            );
        } else {
            setError('Your last changes are not saved yet. Save, then attach.');
            setBusy(null);
        }
    };

    const detach = async (application: BuilderApplication) => {
        if (
            await confirmAction({
                title: `Remove this ${kind} from the application?`,
                description: `It will no longer be part of “${application.title}”. The ${kind} itself is kept.`,
                confirmLabel: 'Detach',
            })
        ) {
            setBusy(application.id);
            setError(null);
            router.delete(`${url}/${application.id}`, options);
        }
    };

    if (applications.length === 0) {
        return (
            <div className="rounded-xl border border-dashed border-scholarly-border-strong p-8 text-center">
                <h3 className="font-bold">You have no applications yet</h3>
                <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-scholarly-slate">
                    Start one from a scholarship and you can attach this {kind}{' '}
                    to it here.
                </p>
                <Link href="/scholarships" className={`${primaryClass} mt-4`}>
                    Browse scholarships
                </Link>
            </div>
        );
    }

    return (
        <div>
            <p className="text-sm leading-6 text-scholarly-slate">
                An attached {kind} always shows its latest saved version.
            </p>
            {error && (
                <p
                    role="alert"
                    className="mt-3 rounded-lg bg-scholarly-coral-soft px-3 py-2 text-sm text-scholarly-coral-dark"
                >
                    {error}
                </p>
            )}
            <ul className="mt-3 divide-y divide-scholarly-border-soft">
                {applications.map((application) => {
                    const attached = application.documents.find(
                        (item) => item.builderDocumentId === documentId,
                    );
                    const others = application.documents.filter(
                        (item) =>
                            item.type === mode &&
                            item.builderDocumentId !== documentId,
                    );

                    return (
                        <li key={application.id} className="py-4">
                            <h3 className="text-sm font-bold">
                                {application.title}
                            </h3>
                            <p className="mt-0.5 text-xs text-scholarly-slate">
                                {application.deadline
                                    ? `Deadline ${application.deadline}`
                                    : 'No deadline given'}
                            </p>
                            {application.documents.length > 0 && (
                                <ul className="mt-2 space-y-0.5 text-xs text-scholarly-slate">
                                    {application.documents.map((item) => (
                                        <li key={item.id}>
                                            {item.title} ({item.statusLabel})
                                            {item.builderDocumentId ===
                                                documentId && ', this document'}
                                        </li>
                                    ))}
                                </ul>
                            )}
                            <div className="mt-3 flex flex-wrap gap-2">
                                {attached ? (
                                    <button
                                        type="button"
                                        disabled={busy !== null}
                                        onClick={() => void detach(application)}
                                        className={quietClass}
                                    >
                                        Detach
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        disabled={busy !== null}
                                        onClick={() =>
                                            void attach(application.id)
                                        }
                                        className={primaryClass}
                                    >
                                        {busy === application.id
                                            ? 'Attaching…'
                                            : `Attach this ${kind}`}
                                    </button>
                                )}
                                {!attached &&
                                    others.map((other) => (
                                        <button
                                            key={other.id}
                                            type="button"
                                            disabled={busy !== null}
                                            onClick={() =>
                                                void attach(
                                                    application.id,
                                                    other.id,
                                                )
                                            }
                                            className={quietClass}
                                        >
                                            Replace “{other.title}”
                                        </button>
                                    ))}
                                <Link
                                    href={`/applications/${application.id}`}
                                    className={quietClass}
                                >
                                    Open application
                                </Link>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
