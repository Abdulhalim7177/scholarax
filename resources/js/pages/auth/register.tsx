import { Form, Head } from '@inertiajs/react';
import TextField from '@/components/text-field';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { describePasswordRules } from '@/lib/password-rules';
import { login } from '@/routes';
import { store } from '@/routes/register';

type Props = {
    passwordRules: string;
};

export default function Register({ passwordRules }: Props) {
    return (
        <>
            <Head title="Sign up" />

            <Form
                {...store.form()}
                resetOnError={['password', 'password_confirmation']}
                resetOnSuccess={['password', 'password_confirmation']}
                className="space-y-5"
            >
                {({ processing, errors }) => (
                    <>
                        <TextField
                            label="Full name"
                            name="name"
                            required
                            autoFocus
                            maxLength={255}
                            autoComplete="name"
                            error={errors.name}
                        />
                        <TextField
                            label="Email address"
                            name="email"
                            type="email"
                            required
                            maxLength={255}
                            autoComplete="username"
                            hint="We’ll send a link here to verify it’s yours."
                            error={errors.email}
                        />
                        <TextField
                            label="Password"
                            name="password"
                            type="password"
                            required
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
                            data-test="register-user-button"
                        >
                            {processing && <Spinner />}
                            Create account
                        </Button>
                    </>
                )}
            </Form>

            <p className="text-center text-sm text-scholarly-slate">
                Already have an account?{' '}
                <TextLink
                    href={login()}
                    data-test="login-link"
                    className="font-medium text-scholarly-blue"
                >
                    Log in
                </TextLink>
            </p>
        </>
    );
}

Register.layout = {
    title: 'Create an account',
    description: 'Find scholarships and get help from mentors.',
};
