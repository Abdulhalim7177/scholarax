import type { UrlMethodPair } from '@inertiajs/core';
import { router } from '@inertiajs/react';
import { usePasskeyVerify } from '@laravel/passkeys/react';
import { KeyRound } from 'lucide-react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Spinner } from '@/components/ui/spinner';
import { dashboard } from '@/routes';

type Props = {
    routes?: {
        options: UrlMethodPair;
        submit: UrlMethodPair;
    };
    label?: string;
    loadingLabel?: string;
    separator?: string;
};

export default function PasskeyVerify({
    routes,
    label,
    loadingLabel,
    separator,
}: Props = {}) {
    const { verify, isLoading, error, isSupported } = usePasskeyVerify({
        ...(routes && {
            routes: {
                options: routes.options.url,
                submit: routes.submit.url,
            },
        }),
        onSuccess: (response) => {
            router.visit(response.redirect ?? dashboard.url());
        },
    });

    if (!isSupported) {
        return null;
    }

    return (
        <>
            <div className="relative">
                <div className="absolute inset-0 flex items-center">
                    <Separator className="w-full bg-scholarly-border-strong" />
                </div>
                <div className="relative flex justify-center text-xs">
                    <span className="bg-scholarly-surface px-3 text-scholarly-slate">
                        {separator ?? 'or'}
                    </span>
                </div>
            </div>

            <div className="grid gap-2">
                <Button
                    type="button"
                    variant="outline"
                    className="h-11 w-full border-scholarly-border-strong bg-scholarly-surface text-scholarly-navy hover:bg-scholarly-blue-soft hover:text-scholarly-navy"
                    onClick={verify}
                    disabled={isLoading}
                >
                    {isLoading ? <Spinner /> : <KeyRound className="h-4 w-4" />}
                    {isLoading
                        ? (loadingLabel ?? 'Waiting for your passkey…')
                        : (label ?? 'Log in with a passkey')}
                </Button>
                {error && <InputError message={error} role="alert" />}
            </div>
        </>
    );
}
