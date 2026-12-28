import { Form, Head } from '@inertiajs/react';
import {
    index as confirmOptions,
    store as confirmStore,
} from '@/actions/Laravel/Passkeys/Http/Controllers/PasskeyConfirmationController';
import PasskeyVerify from '@/components/passkey-verify';
import TextField from '@/components/text-field';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { store } from '@/routes/password/confirm';

export default function ConfirmPassword({
    hasPasskeys,
}: {
    hasPasskeys: boolean;
}) {
    return (
        <>
            <Head title="Confirm password" />

            <Form
                {...store.form()}
                resetOnError={['password']}
                resetOnSuccess={['password']}
                className="space-y-5"
            >
                {({ processing, errors }) => (
                    <>
                        <TextField
                            label="Password"
                            name="password"
                            type="password"
                            required
                            autoFocus
                            autoComplete="current-password"
                            error={errors.password}
                        />
                        <Button
                            type="submit"
                            className="h-11 w-full"
                            disabled={processing}
                            data-test="confirm-password-button"
                        >
                            {processing && <Spinner />}
                            Confirm password
                        </Button>
                    </>
                )}
            </Form>

            {hasPasskeys && (
                <PasskeyVerify
                    routes={{
                        options: confirmOptions(),
                        submit: confirmStore(),
                    }}
                    label="Confirm with a passkey"
                    loadingLabel="Confirming…"
                />
            )}
        </>
    );
}

ConfirmPassword.layout = {
    title: 'Confirm it’s you',
    description: 'Enter your password to open your security settings.',
};
