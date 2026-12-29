import type {
    BuilderDocument,
    BuilderDraft,
    BuilderProgress,
} from '@/types/builder';

const AUTOSAVE_DELAY = 1400;
const RETRY_DELAYS = [3_000, 10_000, 30_000, 60_000];
/** Browsers refuse larger bodies on requests that outlive the page. */
const KEEPALIVE_LIMIT = 60_000;

export type SaveState = {
    status: 'saved' | 'unsaved' | 'saving' | 'error' | 'conflict';
    lastSavedAt: string | null;
    message: string | null;
    progress: BuilderProgress;
};

type Changes = Record<string, unknown>;
type SavedVersion = {
    revision: number;
    lastSavedAt: string | null;
    progress: BuilderProgress;
    draft: BuilderDraft;
};
type PendingSave = { id: string; changes: Changes; draft: BuilderDraft };
type Stash = { revision: number; draft: BuilderDraft };

/**
 * The last version saved from this browser tab, by document. The Back button
 * reopens a page as it was first loaded, which can be older than this.
 */
const savedHere = new Map<string, SavedVersion>();

export function draftOf(document: BuilderDocument): BuilderDraft {
    return {
        title: document.title,
        templateId: document.templateId,
        details: document.details,
        settings: document.settings,
        sections: document.sections,
    };
}

/**
 * Reduce a value to what the server stores: trimmed text and no empty fields.
 * Without this, a document read back would seem to differ from the one sent.
 */
function canonical(value: unknown): unknown {
    if (typeof value === 'string' || typeof value === 'number') {
        return String(value).trim();
    }

    if (Array.isArray(value)) {
        return value.map(canonical);
    }

    if (value !== null && typeof value === 'object') {
        return Object.entries(value)
            .map(([key, item]) => [key, canonical(item)] as const)
            .filter(([, item]) => item !== '' && item != null)
            .sort(([a], [b]) => (a < b ? -1 : 1));
    }

    return value;
}

const same = (a: unknown, b: unknown): boolean =>
    a === b || JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));

/** List what changed between two drafts, in the form the server expects. */
export function changesBetween(from: BuilderDraft, to: BuilderDraft): Changes {
    const changes: Changes = {};

    if (from.title !== to.title && to.title.trim() !== '') {
        changes.title = to.title;
    }

    if (from.templateId !== to.templateId && to.templateId !== null) {
        changes.builder_template_id = to.templateId;
    }

    if (!same(from.details, to.details)) {
        changes.details = to.details;
    }

    if (!same(from.settings, to.settings)) {
        changes.settings = to.settings;
    }

    const before = new Map(
        from.sections.map((section) => [section.key, section]),
    );
    const changed = to.sections.filter(
        (section) => !same(before.get(section.key), section),
    );

    if (changed.length > 0) {
        changes.sections = changed.map((section) => ({
            ...section,
            // An empty heading is a heading being retyped.
            title:
                section.title.trim() ||
                before.get(section.key)?.title ||
                'Untitled section',
        }));
    }

    const order = to.sections.map((section) => section.key);

    if (
        !same(
            from.sections.map((section) => section.key),
            order,
        )
    ) {
        changes.order = order;
    }

    return changes;
}

function cookie(name: string): string {
    const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));

    return match ? decodeURIComponent(match[1]) : '';
}

export function requestHeaders(): Record<string, string> {
    return {
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        'X-XSRF-TOKEN': cookie('XSRF-TOKEN'),
    };
}

/**
 * Saves one document while it is being edited.
 *
 * Only one request runs at a time and each names the revision it was based on,
 * so a slow or repeated request can never replace newer text. Until a change
 * has reached the server, a copy is kept in this browser.
 */
export class DocumentSaver {
    private state: SaveState;

    private readonly listeners = new Set<() => void>();

    private readonly url: string;

    private readonly stashKey: string;

    /** What the server holds. */
    private saved: BuilderDraft;

    /** What is on the screen. */
    private latest: BuilderDraft;

    private revision: number;

    private timer: number | undefined;

    private running: Promise<boolean> | null = null;

    /** A save whose answer has not arrived, kept to be sent again unchanged. */
    private pending: PendingSave | null = null;

    private failures = 0;

    private isOpen = false;

    private theirs: BuilderDocument | null = null;

    constructor(source: BuilderDocument) {
        this.url = `/cv-sop-builder/documents/${source.id}`;
        this.stashKey = `builder-draft-${source.id}`;
        const newer = savedHere.get(this.url);
        const start =
            newer && newer.revision > source.revision
                ? newer
                : { ...source, draft: draftOf(source) };
        this.saved = start.draft;
        this.latest = this.saved;
        this.revision = start.revision;
        this.state = {
            status: 'saved',
            lastSavedAt: start.lastSavedAt,
            message: null,
            progress: start.progress,
        };
        this.recover(source);
    }

    /** The draft to start from, including anything recovered. */
    get draft(): BuilderDraft {
        return this.latest;
    }

    subscribe = (listener: () => void): (() => void) => {
        this.listeners.add(listener);

        return () => this.listeners.delete(listener);
    };

    snapshot = (): SaveState => this.state;

    /** Take over a newer draft and save it once typing pauses. */
    change(draft: BuilderDraft): void {
        this.latest = draft;

        if (this.state.status === 'conflict') {
            this.stash();

            return;
        }

        if (!this.hasChanges()) {
            if (this.running === null && this.pending === null) {
                this.settle();
            }

            return;
        }

        this.stash();
        this.update({ status: 'unsaved', message: null });
        this.schedule(AUTOSAVE_DELAY);
    }

    /** Save everything now. Resolves to false if something is not saved. */
    async flush(manual = false): Promise<boolean> {
        window.clearTimeout(this.timer);

        while (this.running !== null) {
            await this.running;
        }

        if (this.state.status === 'conflict') {
            return false;
        }

        if (this.pending === null && !this.hasChanges() && !manual) {
            return true;
        }

        this.running = this.send(manual);
        const succeeded = await this.running;
        this.running = null;

        // Something may have been typed while the request was on its way.
        return succeeded && this.hasChanges() ? this.flush() : succeeded;
    }

    /** Start, or carry on after `release` when the editor is still there. */
    open(): void {
        this.isOpen = true;

        if (this.state.status === 'unsaved') {
            this.schedule(AUTOSAVE_DELAY);
        }
    }

    /** Save what is left once the editor is really gone. */
    release(): void {
        this.isOpen = false;
        window.setTimeout(() => {
            if (!this.isOpen) {
                void this.flush();
            }
        });
    }

    /** Make a last attempt as the browser tab closes. */
    close(): void {
        window.clearTimeout(this.timer);

        if (
            this.running !== null ||
            this.pending !== null ||
            this.state.status === 'conflict' ||
            !this.hasChanges()
        ) {
            // Whatever is left is in the stash and recovered on the next visit.
            return;
        }

        const body = this.body(
            crypto.randomUUID(),
            changesBetween(this.saved, this.latest),
            false,
        );

        if (body.length < KEEPALIVE_LIMIT) {
            void fetch(this.url, {
                method: 'PATCH',
                keepalive: true,
                headers: {
                    ...requestHeaders(),
                    'Content-Type': 'application/json',
                },
                body,
            }).catch(() => undefined);
        }
    }

    /** Settle a conflict by keeping one of the two versions. */
    resolve(choice: 'mine' | 'theirs'): BuilderDraft {
        if (this.theirs !== null) {
            this.accept(this.theirs);
            this.theirs = null;

            if (choice === 'theirs') {
                this.latest = this.saved;
            }

            this.update({ status: 'unsaved', message: null });
        }

        if (this.hasChanges()) {
            void this.flush();
        } else {
            this.settle();
        }

        return this.latest;
    }

    /** Continue from a version that came from the server. */
    private accept(document: BuilderDocument): void {
        this.saved = draftOf(document);
        this.revision = document.revision;
        this.update({
            lastSavedAt: document.lastSavedAt,
            progress: document.progress,
        });
    }

    private hasChanges(): boolean {
        return Object.keys(changesBetween(this.saved, this.latest)).length > 0;
    }

    private async send(manual: boolean): Promise<boolean> {
        this.pending ??= {
            id: crypto.randomUUID(),
            changes: changesBetween(this.saved, this.latest),
            draft: this.latest,
        };
        const save = this.pending;
        this.update({ status: 'saving', message: null });

        let response: Response;

        try {
            response = await fetch(this.url, {
                method: 'PATCH',
                headers: {
                    ...requestHeaders(),
                    'Content-Type': 'application/json',
                },
                body: this.body(save.id, save.changes, manual),
            });
        } catch {
            return this.fail('You seem to be offline.', true);
        }

        if (response.status === 409) {
            const answer = (await response.json()) as {
                document: BuilderDocument;
            };
            this.pending = null;
            this.accept(answer.document);

            if (!this.hasChanges()) {
                // The other save already holds the same text.
                this.settle();

                return true;
            }

            this.theirs = answer.document;
            this.update({ status: 'conflict', message: null });

            return false;
        }

        if (response.status === 422) {
            const answer = (await response.json()) as { message?: string };
            // Sending the same values again would fail again.
            this.pending = null;

            return this.fail(answer.message ?? 'Check your last change.');
        }

        if (response.status === 401 || response.status === 403) {
            return this.fail(
                'You are signed out. Sign in from another tab, then save again.',
            );
        }

        if (!response.ok) {
            return this.fail('The server did not answer properly.', true);
        }

        const answer = (await response.json()) as {
            revision: number;
            lastSavedAt: string | null;
            progress: BuilderProgress;
        };
        this.revision = answer.revision;
        this.saved = save.draft;
        this.pending = null;
        this.failures = 0;
        savedHere.set(this.url, { ...answer, draft: save.draft });
        this.update({
            lastSavedAt: answer.lastSavedAt,
            progress: answer.progress,
        });

        if (this.hasChanges()) {
            this.stash();
            this.update({ status: 'unsaved' });
            this.schedule(AUTOSAVE_DELAY);
        } else {
            this.settle();
        }

        return true;
    }

    private body(id: string, changes: Changes, manual: boolean): string {
        return JSON.stringify({
            ...changes,
            revision: this.revision,
            save_id: id,
            autosave: !manual,
        });
    }

    private fail(message: string, retry = false): false {
        this.update({ status: 'error', message });

        if (retry) {
            const delay =
                RETRY_DELAYS[Math.min(this.failures, RETRY_DELAYS.length - 1)];
            this.failures++;
            this.schedule(delay);
        }

        return false;
    }

    private schedule(delay: number): void {
        window.clearTimeout(this.timer);
        this.timer = window.setTimeout(() => void this.flush(), delay);
    }

    private settle(): void {
        try {
            localStorage.removeItem(this.stashKey);
        } catch {
            // Storage can be blocked. Saving to the server does not need it.
        }

        this.update({ status: 'saved', message: null });
    }

    private stash(): void {
        try {
            const stash: Stash = {
                revision: this.revision,
                draft: this.latest,
            };
            localStorage.setItem(this.stashKey, JSON.stringify(stash));
        } catch {
            // Storage can be full or blocked. The next save still runs.
        }
    }

    /** Pick up changes that never reached the server on the last visit. */
    private recover(source: BuilderDocument): void {
        let stash: Stash | null = null;

        try {
            stash = JSON.parse(
                localStorage.getItem(this.stashKey) ?? 'null',
            ) as Stash | null;
        } catch {
            return;
        }

        if (stash === null) {
            return;
        }

        this.latest = stash.draft;

        if (!this.hasChanges()) {
            this.latest = this.saved;
            this.settle();
        } else if (stash.revision === this.revision) {
            this.state = { ...this.state, status: 'unsaved' };
        } else {
            this.theirs = source;
            this.state = { ...this.state, status: 'conflict' };
        }
    }

    private update(change: Partial<SaveState>): void {
        this.state = { ...this.state, ...change };
        this.listeners.forEach((listener) => listener());
    }
}
