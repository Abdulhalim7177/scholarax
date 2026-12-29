import type { BuilderDraft } from '@/types/builder';

/** A draft that has not reached the server, kept in this browser. */
export type StoredDraft = {
    userId: number;
    storedAt: number;
    revision: number;
    draft: BuilderDraft;
};

const PREFIX = 'builder-draft-';
const WEEK = 7 * 24 * 60 * 60 * 1000;

/** Storage can be full, blocked or damaged. Saving never depends on it. */
function attempt<Result>(task: () => Result): Result | null {
    try {
        return task();
    } catch {
        return null;
    }
}

function read(key: string): StoredDraft | null {
    return attempt(
        () => JSON.parse(localStorage.getItem(key) ?? 'null') as StoredDraft,
    );
}

export function storeDraft(documentId: number, stored: StoredDraft): void {
    attempt(() =>
        localStorage.setItem(PREFIX + documentId, JSON.stringify(stored)),
    );
}

export function readDraft(
    documentId: number,
    userId: number,
): StoredDraft | null {
    const stored = read(PREFIX + documentId);

    return stored?.userId === userId ? stored : null;
}

export function forgetDraft(documentId: number): void {
    attempt(() => localStorage.removeItem(PREFIX + documentId));
}

/**
 * Remove drafts that are old or not this person's. Several people may share
 * a computer. Without a person, every draft goes.
 */
export function purgeDrafts(userId: number | null): void {
    attempt(() => {
        for (const key of Object.keys(localStorage)) {
            if (key.startsWith(PREFIX)) {
                const stored = read(key);

                if (
                    stored === null ||
                    stored.userId !== userId ||
                    Date.now() - stored.storedAt > WEEK
                ) {
                    localStorage.removeItem(key);
                }
            }
        }
    });
}

type OpenEditor = { flush: () => Promise<boolean> };

/** Editors on the screen now, so signing out can save them first. */
export const openEditors = new Set<OpenEditor>();

export async function saveOpenEditors(): Promise<boolean> {
    const results = await Promise.all(
        [...openEditors].map((editor) => editor.flush()),
    );

    return results.every(Boolean);
}
