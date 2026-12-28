import { Form, Head, usePage } from '@inertiajs/react';
import PasskeyVerify from '@/components/passkey-verify';
import StatusMessage from '@/components/status-message';
import TextField from '@/components/text-field';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { register } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

type Props = {
    status?: string;
    canResetPassword: boolean;
};

export default function Login({ status, canResetPassword }: Props) {
    // Set when someone was sent here, such as after their account was suspended.
    const { errors: pageErrors } = usePage().props;

    return (
        <>
            <Head title="Log in" />

            {status && <StatusMessage>{status}</StatusMessage>}

            <Form
                {...store.form()}
                resetOnError={['password']}
                resetOnSuccess={['password']}
                className="space-y-5"
            >
                {({ processing, errors }) => (
                    <>
                        <TextField
                            label="Email address"
                            name="email"
                            type="email"
                            required
                            autoFocus
                            autoComplete="username"
                            error={errors.email ?? pageErrors.email}
                        />
                        <TextField
                            label="Password"
                            name="password"
                            type="password"
                            required
                            autoComplete="current-password"
                            error={errors.password}
                        />

                        <div className="flex items-center justify-between gap-4">
                            <div className="flex items-center gap-2.5">
                                <Checkbox id="remember" name="remember" />
                                <Label htmlFor="remember">Remember me</Label>
                            </div>
                            {canResetPassword && (
                                <TextLink
                                    href={request()}
                                    className="text-sm text-scholarly-blue"
                                >
                                    Forgot password?
                                </TextLink>
                            )}
                        </div>

                        <Button
                            type="submit"
                            className="h-11 w-full"
                            disabled={processing}
                            data-test="login-button"
                        >
                            {processing && <Spinner />}
                            Log in
                        </Button>
                    </>
                )}
            </Form>

            <PasskeyVerify label="Log in with a passkey" />

            <p className="text-center text-sm text-scholarly-slate">
                Don’t have an account?{' '}
                <TextLink
                    href={register()}
                    data-test="register-link"
                    className="font-medium text-scholarly-blue"
                >
                    Sign up
                </TextLink>
            </p>
        </>
    );
}

Login.layout = {
    title: 'Welcome back',
    description: 'Log in to pick up where you left off.',
};
