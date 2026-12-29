import { Link, router } from '@inertiajs/react';
import { Copy, Eye, MoreHorizontal, Pencil, Star, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { confirmAction } from '@/components/confirm-dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { requestHeaders } from '@/lib/builder/document-saver';
import { relativeTime } from '@/lib/format';
import type { BuilderDocumentSummary } from '@/types/builder';
import { controlClass } from './field-input';

/** One document in the list, with everything that can be done to it. */
export default function DocumentCard({
    document,
}: {
    document: BuilderDocumentSummary;
}) {
    const [name, setName] = useState<string | null>(null);
    const url = `/cv-sop-builder/documents/${document.id}`;
    const kind = document.type === 'cv' ? 'CV' : 'statement';
    const options = { preserveScroll: true };

    const rename = async () => {
        const title = name?.trim() ?? '';
        setName(null);

        if (title === '' || title === document.title) {
            return;
        }

        const response = await fetch(url, {
            method: 'PATCH',
            headers: {
                ...requestHeaders(),
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                title,
                revision: document.revision,
                save_id: crypto.randomUUID(),
            }),
        }).catch(() => null);

        if (!response?.ok) {
            toast.error(
                response?.status === 409
                    ? 'This was changed somewhere else. Try again.'
                    : 'The new name could not be saved. Try again.',
            );
        }

        router.reload({ only: ['documents'] });
    };

    const remove = async () => {
        const count = document.attachments.length;
        const titles = document.attachments
            .map(({ applicationTitle }) => `“${applicationTitle}”`)
            .join(', ');

        if (
            await confirmAction({
                title: `Delete “${document.title}”?`,
                description:
                    count === 0
                        ? `This ${kind} cannot be brought back.`
                        : `This ${kind} cannot be brought back. It will also be removed from ${count === 1 ? 'your application for' : 'your applications for'} ${titles}.`,
                confirmLabel: `Delete ${kind}`,
            })
        ) {
            router.delete(url, { ...options, data: { detach: count > 0 } });
        }
    };

    return (
        <article className="flex flex-col rounded-2xl border border-scholarly-border bg-scholarly-surface p-5">
            <div className="flex items-start gap-2">
                {name === null ? (
                    <h3 className="min-w-0 flex-1 font-display text-xl leading-snug break-words">
                        <Link href={url} className="hover:text-scholarly-blue">
                            {document.title}
                        </Link>
                    </h3>
                ) : (
                    <form
                        className="flex min-w-0 flex-1 gap-2"
                        onSubmit={(event) => {
                            event.preventDefault();
                            void rename();
                        }}
                    >
                        <input
                            autoFocus
                            aria-label="New name"
                            value={name}
                            maxLength={120}
                            onChange={(event) => setName(event.target.value)}
                            onKeyDown={(event) =>
                                event.key === 'Escape' && setName(null)
                            }
                            className={`${controlClass} h-10 min-w-0`}
                        />
                        <button
                            type="submit"
                            className="h-10 shrink-0 rounded-lg bg-scholarly-blue px-3 text-sm font-bold text-white"
                        >
                            Rename
                        </button>
                    </form>
                )}
                <DropdownMenu>
                    <DropdownMenuTrigger
                        aria-label={`Actions for ${document.title}`}
                        className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-scholarly-slate hover:bg-scholarly-blue-soft hover:text-scholarly-blue"
                    >
                        <MoreHorizontal className="size-5" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                        align="end"
                        // Otherwise closing the menu takes focus from the name.
                        onCloseAutoFocus={(event) =>
                            name !== null && event.preventDefault()
                        }
                    >
                        <DropdownMenuItem
                            onSelect={() => setName(document.title)}
                        >
                            <Pencil /> Rename
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            onSelect={() =>
                                router.post(`${url}/duplicate`, {}, options)
                            }
                        >
                            <Copy /> Duplicate
                        </DropdownMenuItem>
                        {!document.isDefault && (
                            <DropdownMenuItem
                                onSelect={() =>
                                    router.post(`${url}/default`, {}, options)
                                }
                            >
                                <Star /> Make default
                            </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onSelect={() => void remove()}>
                            <Trash2 /> Delete
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
            <p className="mt-1 text-xs text-scholarly-slate">
                {document.isDefault && (
                    <strong className="text-scholarly-teal-dark">
                        Default {kind}.{' '}
                    </strong>
                )}
                {document.templateName} template
                {document.lastSavedAt &&
                    `, saved ${relativeTime(document.lastSavedAt).toLowerCase()}`}
            </p>
            <div className="mt-4 flex items-center gap-3 text-sm">
                <span
                    aria-hidden
                    className="h-1.5 flex-1 overflow-hidden rounded-full bg-scholarly-blue-soft"
                >
                    <span
                        className="block h-full rounded-full bg-scholarly-blue"
                        style={{ width: `${document.progress.strength}%` }}
                    />
                </span>
                <span className="font-bold">{document.progress.strength}%</span>
                <span className="text-xs text-scholarly-slate">
                    {document.progress.strengthLabel}
                </span>
            </div>
            <p className="mt-3 text-sm leading-6 text-scholarly-slate">
                {document.attachments.length === 0
                    ? 'Not attached to an application'
                    : `Attached to ${document.attachments
                          .map(({ applicationTitle }) => applicationTitle)
                          .join(', ')}`}
            </p>
            <div className="mt-auto flex gap-2 pt-4">
                <Link
                    href={url}
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-scholarly-blue px-4 text-sm font-bold text-white transition hover:bg-scholarly-blue-hover"
                >
                    <Pencil className="size-4" /> Edit
                </Link>
                <Link
                    href={`${url}/preview`}
                    className="inline-flex h-10 items-center gap-2 rounded-xl border border-scholarly-border px-4 text-sm font-bold text-scholarly-blue transition hover:border-scholarly-blue"
                >
                    <Eye className="size-4" /> Preview
                </Link>
            </div>
        </article>
    );
}
