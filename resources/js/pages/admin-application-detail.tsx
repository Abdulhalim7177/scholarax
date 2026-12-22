import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    CheckCircle2,
    Clock3,
    ExternalLink,
    FileText,
    ListChecks,
} from 'lucide-react';
import { useState } from 'react';

import { adminToneClasses } from '@/lib/admin-tones';
import { relativeTime } from '@/lib/format';
import type { AdminApplicationDetailProps } from '@/types/domain';

type Task = {
    id: number;
    title: string;
    description: string | null;
    due: string | null;
    completed: boolean;
    type: string;
};

type Document = {
    id: number;
    name?: string;
    title?: string;
    status: string;
    statusLabel?: string;
    type?: string;
};

type History = {
    id: number;
    fromLabel?: string | null;
    toLabel?: string;
    note?: string | null;
    changedBy?: string | null;
    createdAt?: string | null;
};

export default function AdminApplicationDetail({
    application,
    statuses,
}: AdminApplicationDetailProps) {
    const [status, setStatus] = useState(application.status);
    const [deadline, setDeadline] = useState(
        application.deadlineAt?.slice(0, 10) ?? '',
    );
    const [note, setNote] = useState('');

    const scholarship = application.scholarship as {
        title: string;
        provider: string;
        country: string;
        level: string;
        field: string;
        funding: string;
        summary: string | null;
    } | null;

    const tasks = (application.tasks ?? []) as Task[];
    const documents = (application.documents ?? []) as Document[];
    const history = (application.history ?? []) as History[];

    const update = () => {
        router.patch(
            `/admin-applications/${application.id}/status`,
            {
                status,
                deadline_at: deadline || null,
                note: note || null,
            },
            { preserveScroll: true },
        );
    };

    return (
        <>
            <Head title={`Application #${application.id}`} />
            <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6 lg:p-8">
                <div className="mx-auto max-w-7xl space-y-7">
                    <Link
                        href="/admin-applications"
                        className="inline-flex items-center gap-2 text-sm font-bold text-scholarly-slate hover:text-scholarly-blue"
                    >
                        <ArrowLeft className="size-4" /> Back to applications
                    </Link>

                    <header className="flex flex-col gap-5 border-b border-scholarly-border pb-6 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <p className="text-sm font-semibold text-scholarly-blue">
                                Application #{application.id}
                            </p>
                            <h1 className="mt-1 font-display text-3xl tracking-[-0.03em] sm:text-4xl">
                                {scholarship?.title ?? 'Scholarship'}
                            </h1>
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                                <span className="rounded-full bg-scholarly-blue-soft px-2.5 py-1 text-xs font-bold text-scholarly-blue">
                                    {application.statusLabel}
                                </span>
                                <span
                                    className={`rounded-full px-2.5 py-1 text-xs font-bold ${application.risk === 'normal' ? 'bg-scholarly-teal-soft text-scholarly-teal-dark' : 'bg-scholarly-coral-soft text-scholarly-coral-dark'}`}
                                >
                                    {application.risk === 'normal'
                                        ? 'On track'
                                        : 'Needs a closer look'}
                                </span>
                                <span className="text-xs text-scholarly-slate">
                                    Updated{' '}
                                    {relativeTime(application.updatedAt)}
                                </span>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <span
                                className={`flex size-11 items-center justify-center rounded-full text-xs font-bold ${adminToneClasses[application.student.tone]}`}
                            >
                                {application.student.initials}
                            </span>
                            <div>
                                <Link
                                    href={`/admin-users/${application.student.id}`}
                                    className="text-sm font-bold hover:text-scholarly-blue"
                                >
                                    {application.student.name}
                                </Link>
                                <p className="text-xs text-scholarly-slate">
                                    {application.student.email}
                                </p>
                            </div>
                        </div>
                    </header>

                    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <Stat
                            label="Progress"
                            value={`${application.progress}%`}
                        />
                        <Stat
                            label="Tasks complete"
                            value={`${(application.taskSummary as { completed: number }).completed}/${(application.taskSummary as { total: number }).total}`}
                        />
                        <Stat
                            label="Documents ready"
                            value={`${(application.documentSummary as { complete: number }).complete}/${(application.documentSummary as { total: number }).total}`}
                        />
                        <Stat
                            label="Submitted"
                            value={relativeTime(application.submittedAt)}
                        />
                    </section>

                    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
                        <div className="space-y-6">
                            <section className="rounded-2xl border border-scholarly-border bg-white p-6 shadow-sm">
                                <h2 className="text-lg font-bold">
                                    Scholarship
                                </h2>
                                {scholarship !== null && (
                                    <>
                                        <p className="mt-1 text-sm text-scholarly-slate">
                                            {scholarship.provider} ·{' '}
                                            {scholarship.country}
                                        </p>
                                        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                                            <Detail
                                                label="Level"
                                                value={scholarship.level || '—'}
                                            />
                                            <Detail
                                                label="Field"
                                                value={scholarship.field || '—'}
                                            />
                                            <Detail
                                                label="Funding"
                                                value={scholarship.funding}
                                            />
                                            <Detail
                                                label="Deadline"
                                                value={
                                                    (application.deadline as string) ??
                                                    '—'
                                                }
                                            />
                                        </dl>
                                        <Link
                                            href={application.scholarshipUrl}
                                            className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-scholarly-blue"
                                        >
                                            View public listing{' '}
                                            <ExternalLink className="size-3.5" />
                                        </Link>
                                    </>
                                )}
                            </section>

                            <section className="rounded-2xl border border-scholarly-border bg-white p-6 shadow-sm">
                                <h2 className="flex items-center gap-2 text-lg font-bold">
                                    <ListChecks className="size-4 text-scholarly-blue" />
                                    Tasks
                                </h2>
                                <div className="mt-4 divide-y divide-scholarly-border-soft">
                                    {tasks.map((task) => (
                                        <div
                                            key={task.id}
                                            className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                                        >
                                            <div>
                                                <p className="text-sm font-semibold">
                                                    {task.title}
                                                </p>
                                                {task.due !== null && (
                                                    <p className="mt-0.5 text-xs text-scholarly-slate">
                                                        Due {task.due}
                                                    </p>
                                                )}
                                            </div>
                                            {task.completed ? (
                                                <CheckCircle2 className="size-4 text-scholarly-teal" />
                                            ) : (
                                                <Clock3 className="size-4 text-scholarly-slate-light" />
                                            )}
                                        </div>
                                    ))}
                                    {tasks.length === 0 && (
                                        <p className="py-6 text-sm text-scholarly-slate">
                                            No tasks created yet.
                                        </p>
                                    )}
                                </div>
                            </section>

                            <section className="rounded-2xl border border-scholarly-border bg-white p-6 shadow-sm">
                                <h2 className="flex items-center gap-2 text-lg font-bold">
                                    <FileText className="size-4 text-scholarly-blue" />
                                    Documents
                                </h2>
                                <div className="mt-4 divide-y divide-scholarly-border-soft">
                                    {documents.map((document) => (
                                        <div
                                            key={document.id}
                                            className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                                        >
                                            <p className="text-sm font-semibold">
                                                {document.name ??
                                                    document.title ??
                                                    'Document'}
                                            </p>
                                            <span className="text-xs font-bold text-scholarly-slate">
                                                {document.statusLabel ??
                                                    document.status}
                                            </span>
                                        </div>
                                    ))}
                                    {documents.length === 0 && (
                                        <p className="py-6 text-sm text-scholarly-slate">
                                            No documents uploaded yet.
                                        </p>
                                    )}
                                </div>
                            </section>

                            <section className="rounded-2xl border border-scholarly-border bg-white p-6 shadow-sm">
                                <h2 className="text-lg font-bold">
                                    Status history
                                </h2>
                                <div className="mt-4 space-y-3">
                                    {history.map((entry) => (
                                        <div
                                            key={entry.id}
                                            className="rounded-lg bg-scholarly-blue-white px-3 py-2"
                                        >
                                            <p className="text-xs font-bold">
                                                {entry.fromLabel ?? 'Started'} →{' '}
                                                {entry.toLabel ?? 'Updated'}
                                            </p>
                                            {entry.note !== null &&
                                                entry.note !== undefined && (
                                                    <p className="mt-1 text-xs text-scholarly-slate">
                                                        {entry.note}
                                                    </p>
                                                )}
                                            <p className="mt-1 text-[11px] text-scholarly-slate-light">
                                                {entry.changedBy ?? 'System'} ·{' '}
                                                {relativeTime(
                                                    entry.createdAt ?? null,
                                                )}
                                            </p>
                                        </div>
                                    ))}
                                    {history.length === 0 && (
                                        <p className="text-sm text-scholarly-slate">
                                            No status changes recorded.
                                        </p>
                                    )}
                                </div>
                            </section>
                        </div>

                        <section className="h-fit rounded-2xl border border-scholarly-border bg-white p-6 shadow-sm">
                            <h2 className="text-lg font-bold">
                                Admin decision
                            </h2>
                            <p className="mt-1 text-xs text-scholarly-slate">
                                Update the stage or deadline on behalf of the
                                learner.
                            </p>
                            <div className="mt-4 space-y-4">
                                <label className="block">
                                    <span className="mb-2 block text-xs font-bold">
                                        Status
                                    </span>
                                    <select
                                        value={status}
                                        onChange={(event) =>
                                            setStatus(event.target.value)
                                        }
                                        className="h-10 w-full rounded-lg border border-scholarly-border bg-scholarly-blue-white px-3 text-xs font-semibold outline-none focus:border-scholarly-blue"
                                    >
                                        {statuses.map((option) => (
                                            <option
                                                key={option.value}
                                                value={option.value}
                                            >
                                                {option.label}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <label className="block">
                                    <span className="mb-2 block text-xs font-bold">
                                        Deadline
                                    </span>
                                    <input
                                        type="date"
                                        value={deadline}
                                        onChange={(event) =>
                                            setDeadline(event.target.value)
                                        }
                                        className="h-10 w-full rounded-lg border border-scholarly-border bg-scholarly-blue-white px-3 text-xs outline-none focus:border-scholarly-blue"
                                    />
                                </label>
                                <label className="block">
                                    <span className="mb-2 block text-xs font-bold">
                                        Note to learner (optional)
                                    </span>
                                    <textarea
                                        value={note}
                                        onChange={(event) =>
                                            setNote(event.target.value)
                                        }
                                        rows={4}
                                        className="w-full rounded-lg border border-scholarly-border bg-scholarly-blue-white px-3 py-2 text-xs outline-none focus:border-scholarly-blue"
                                    />
                                </label>
                                <button
                                    type="button"
                                    onClick={update}
                                    className="h-10 w-full rounded-lg bg-scholarly-blue text-xs font-bold text-white hover:bg-scholarly-blue-dark"
                                >
                                    Save application
                                </button>
                            </div>
                        </section>
                    </div>
                </div>
            </div>
        </>
    );
}

function Stat({ label, value }: { label: string; value: string }) {
    return (
        <div className="rounded-2xl border border-scholarly-border bg-white p-5 shadow-sm">
            <p className="text-2xl font-bold">{value}</p>
            <p className="mt-1 text-sm font-semibold">{label}</p>
        </div>
    );
}

function Detail({ label, value }: { label: string; value: string }) {
    return (
        <div>
            <dt className="text-[11px] font-bold tracking-[0.1em] text-scholarly-slate uppercase">
                {label}
            </dt>
            <dd className="mt-1 text-sm font-semibold">{value}</dd>
        </div>
    );
}

AdminApplicationDetail.layout = () => ({
    breadcrumbs: [{ title: 'Applications', href: '/admin-applications' }],
});
