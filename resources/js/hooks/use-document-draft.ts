import { usePage } from '@inertiajs/react';
import { useEffect, useState, useSyncExternalStore } from 'react';

import { DocumentSaver } from '@/lib/builder/document-saver';
import type {
    BuilderDocument,
    BuilderDraft,
    BuilderSection,
} from '@/types/builder';

/** Hold a document while it is edited, and keep it saved. */
export function useDocumentDraft(document: BuilderDocument) {
    const userId = usePage().props.auth.user.id;
    const [saver] = useState(() => new DocumentSaver(document, userId));
    const [draft, setDraft] = useState(saver.draft);
    const saveState = useSyncExternalStore(saver.subscribe, saver.snapshot);

    useEffect(() => {
        const close = () => saver.close();
        saver.open();
        window.addEventListener('pagehide', close);

        return () => {
            window.removeEventListener('pagehide', close);
            saver.release();
        };
    }, [saver]);

    const edit = (update: (current: BuilderDraft) => BuilderDraft) => {
        // From the saver, so that two edits in a row build on each other.
        const next = update(saver.draft);
        saver.change(next);
        setDraft(next);
    };

    return {
        draft,
        saveState,
        edit,
        editSection: (key: string, change: Partial<BuilderSection>) =>
            edit((current) => ({
                ...current,
                sections: current.sections.map((section) =>
                    section.key === key ? { ...section, ...change } : section,
                ),
            })),
        save: (manual = false) => saver.flush(manual),
        resolveConflict: (choice: 'mine' | 'theirs') =>
            setDraft(saver.resolve(choice)),
    };
}
