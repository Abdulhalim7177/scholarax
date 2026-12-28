import { useSyncExternalStore } from 'react';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

type ConfirmOptions = {
    title: string;
    description?: string;
    confirmLabel?: string;
};

type PendingConfirm = ConfirmOptions & {
    resolve: (confirmed: boolean) => void;
};

let pending: PendingConfirm | null = null;
const listeners = new Set<() => void>();

function setPending(next: PendingConfirm | null) {
    pending = next;
    listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
    listeners.add(listener);

    return () => listeners.delete(listener);
}

function settle(confirmed: boolean) {
    pending?.resolve(confirmed);
    setPending(null);
}

/**
 * Ask the user to confirm a destructive action.
 */
export function confirmAction(options: ConfirmOptions): Promise<boolean> {
    pending?.resolve(false);

    return new Promise((resolve) => setPending({ ...options, resolve }));
}

export function ConfirmDialog() {
    const current = useSyncExternalStore(
        subscribe,
        () => pending,
        () => null,
    );

    return (
        <Dialog
            open={current !== null}
            onOpenChange={(open) => {
                if (!open) {
                    settle(false);
                }
            }}
        >
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{current?.title}</DialogTitle>
                    <DialogDescription>
                        {current?.description ?? 'This cannot be undone.'}
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <Button variant="outline" onClick={() => settle(false)}>
                        Go back
                    </Button>
                    <Button variant="destructive" onClick={() => settle(true)}>
                        {current?.confirmLabel ?? 'Delete'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
