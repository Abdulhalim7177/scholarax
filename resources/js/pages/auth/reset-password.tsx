import { Form, Head } from '@inertiajs/react';
import TextField from '@/components/text-field';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { describePasswordRules } from '@/lib/password-rules';
import { request, update } from '@/routes/password';

type Props = {
    token: string;
    email: string | null;
    passwordRules: string;
};

export default function ResetPassword({ token, email, passwordRules }: Props) {
    return (
        <>
            <Head title="Reset password" />

            <Form
                {...update.form()}
                transform={(data) => ({ ...data, token })}
                resetOnError={['password', 'password_confirmation']}
                resetOnSuccess={['password', 'password_confirmation']}
                className="space-y-5"
            >
                {({ processing, errors }) => (
                    <>
                        <TextField
                            label="Email address"
                            name="email"
                            type="email"
                            required
                            autoComplete="username"
                            defaultValue={email ?? ''}
                            readOnly={Boolean(email)}
                            className="read-only:bg-scholarly-blue-white"
                            error={errors.email}
                        />
                        <TextField
                            label="New password"
                            name="password"
                            type="password"
                            required
                            autoFocus
                            autoComplete="new-password"
                            passwordrules={passwordRules}
                            hint={describePasswordRules(passwordRules)}
                            error={errors.password}
                        />
                        <TextField
                            label="Confirm password"
                            name="password_confirmation"
                            type="password"
                            required
                            autoComplete="new-password"
                            passwordrules={passwordRules}
                            error={errors.password_confirmation}
                        />

                        <Button
                            type="submit"
                            className="h-11 w-full"
                            disabled={processing}
                            data-test="reset-password-button"
                        >
                            {processing && <Spinner />}
                            Reset password
                        </Button>
                    </>
                )}
            </Form>

            <p className="text-center text-sm text-scholarly-slate">
                Link expired?{' '}
                <TextLink
                    href={request()}
                    className="font-medium text-scholarly-blue"
                >
                    Send a new one
                </TextLink>
            </p>
        </>
    );
}

ResetPassword.layout = {
    title: 'Reset password',
    description:
        'Choose a new password. Every device you’re logged in on will be logged out.',
};
