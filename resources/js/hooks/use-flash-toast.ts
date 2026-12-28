import { router } from '@inertiajs/react';
import { useEffect } from 'react';
import { toast } from 'sonner';
import type { FlashToast } from '@/types/ui';

export function useFlashToast(): void {
    useEffect(() => {
        return router.on('flash', (event) => {
            const flash = (event as CustomEvent).detail?.flash;
            const data = flash?.toast as FlashToast | undefined;

            if (!data) {
                return;
            }

            toast[data.type](data.message);
        });
    }, []);

    // A rejected save whose reason is not shown next to a field would look
    // like nothing happened, so say it here instead.
    useEffect(() => {
        return router.on('error', (event) => {
            const messages = Object.values(event.detail.errors).map(String);

            window.setTimeout(() => {
                const visible = document.body.innerText;

                if (
                    messages.length > 0 &&
                    !messages.some((message) => visible.includes(message))
                ) {
                    toast.error(messages[0]);
                }
            }, 100);
        });
    }, []);
}
