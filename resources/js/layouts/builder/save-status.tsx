import { CircleAlert, CircleCheck, CloudUpload, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';

import type { SaveState } from '@/lib/builder/document-saver';

function savedLabel(savedAt: string | null): string {
    if (savedAt === null) {
        return 'Nothing to save yet';
    }

    const minutes = Math.floor(
        (Date.now() - new Date(savedAt).getTime()) / 60_000,
    );

    if (minutes < 1) {
        return 'Saved just now';
    }

    if (minutes < 60) {
        return `Saved ${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ago`;
    }

    return `Saved ${new Date(savedAt).toLocaleString(undefined, {
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
    })}`;
}

/** Says whether the text on the screen has reached the server. */
export default function SaveStatus({ state }: { state: SaveState }) {
    const [, setTick] = useState(0);

    // Keeps "Saved 3 minutes ago" true while nothing else happens.
    useEffect(() => {
        const timer = window.setInterval(
            () => setTick((tick) => tick + 1),
            30_000,
        );

        return () => window.clearInterval(timer);
    }, []);

    const {
        icon: Icon,
        label,
        tone,
    } = {
        saved: {
            icon: CircleCheck,
            label: savedLabel(state.lastSavedAt),
            tone: 'text-scholarly-teal-dark',
        },
        unsaved: {
            icon: CloudUpload,
            label: 'Unsaved changes',
            tone: 'text-scholarly-slate',
        },
        saving: {
            icon: Loader2,
            label: 'Saving…',
            tone: 'text-scholarly-slate',
        },
        error: {
            icon: CircleAlert,
            label: 'Save failed',
            tone: 'text-scholarly-coral-dark',
        },
        conflict: {
            icon: CircleAlert,
            label: 'Changed somewhere else',
            tone: 'text-scholarly-coral-dark',
        },
    }[state.status];

    return (
        <p
            role="status"
            aria-label="Save status"
            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${tone}`}
        >
            <Icon
                aria-hidden
                className={`size-4 ${state.status === 'saving' ? 'animate-spin motion-reduce:animate-none' : ''}`}
            />
            {label}
        </p>
    );
}
