import { Form, Head } from '@inertiajs/react';
import StatusMessage from '@/components/status-message';
import TextField from '@/components/text-field';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { login } from '@/routes';
import { email } from '@/routes/password';

export default function ForgotPassword({ status }: { status?: string }) {
    return (
        <>
            <Head title="Forgot password" />

            {status && <StatusMessage>{status}</StatusMessage>}

            <Form {...email.form()} className="space-y-5">
                {({ processing, errors }) => (
                    <>
                        <TextField
                            label="Email address"
                            name="email"
                            type="email"
                            required
                            autoFocus
                            autoComplete="username"
                            error={errors.email}
                        />
                        <Button
                            type="submit"
                            className="h-11 w-full"
                            disabled={processing}
                            data-test="email-password-reset-link-button"
                        >
                            {processing && <Spinner />}
                            Send reset link
                        </Button>
                    </>
                )}
            </Form>

            <p className="text-center text-sm text-scholarly-slate">
                Remember your password?{' '}
                <TextLink
                    href={login()}
                    className="font-medium text-scholarly-blue"
                >
                    Log in
                </TextLink>
            </p>
        </>
    );
}

ForgotPassword.layout = {
    title: 'Forgot password',
    description: 'Enter your email and we’ll send you a link to reset it.',
};
