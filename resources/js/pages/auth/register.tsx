import { Form, Head } from '@inertiajs/react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { login } from '@/routes';
import { store } from '@/routes/register';

type Props = {
    passwordRules: string;
};

export default function Register({ passwordRules }: Props) {
    return (
        <>
            <Head title="Register" />

            <div className="flex min-h-svh items-center justify-center bg-scholarly-blue-white px-4 py-8 text-scholarly-navy sm:px-6 sm:py-12">
                <div className="w-full max-w-md rounded-2xl border border-scholarly-border bg-white p-6 shadow-xl shadow-scholarly-navy/5 sm:p-8">
                    <div className="text-center">
                        <div className="flex justify-center">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-scholarly-blue text-white shadow-lg">
                                <span className="text-xl">S</span>
                            </div>
                        </div>
                        <h2 className="mt-6 text-2xl font-bold tracking-tight text-scholarly-navy">
                            Create an account
                        </h2>
                        <p className="mt-2 text-sm text-scholarly-slate">
                            Join Scholarly to find scholarships and mentors
                        </p>
                    </div>

                    <div className="mt-8 space-y-6">
                        <Form
                            {...store.form()}
                            resetOnSuccess={[
                                'password',
                                'password_confirmation',
                            ]}
                            disableWhileProcessing
                            className="space-y-5"
                        >
                            {({ processing, errors }) => (
                                <>
                                    <div className="grid gap-2">
                                        <Label
                                            htmlFor="name"
                                            className="text-scholarly-navy"
                                        >
                                            Full name
                                        </Label>
                                        <Input
                                            id="name"
                                            type="text"
                                            required
                                            autoFocus
                                            tabIndex={1}
                                            autoComplete="name"
                                            name="name"
                                            placeholder="Jane Doe"
                                            className="bg-white text-scholarly-navy placeholder:text-scholarly-slate-light"
                                        />
                                        <InputError
                                            message={errors.name}
                                            className="mt-2"
                                        />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label
                                            htmlFor="email"
                                            className="text-scholarly-navy"
                                        >
                                            Email address
                                        </Label>
                                        <Input
                                            id="email"
                                            type="email"
                                            required
                                            tabIndex={2}
                                            autoComplete="email"
                                            name="email"
                                            placeholder="email@example.com"
                                            className="bg-white text-scholarly-navy placeholder:text-scholarly-slate-light"
                                        />
                                        <InputError message={errors.email} />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label
                                            htmlFor="password"
                                            className="text-scholarly-navy"
                                        >
                                            Password
                                        </Label>
                                        <PasswordInput
                                            id="password"
                                            required
                                            tabIndex={3}
                                            autoComplete="new-password"
                                            name="password"
                                            placeholder="••••••••"
                                            passwordrules={passwordRules}
                                            className="bg-white text-scholarly-navy placeholder:text-scholarly-slate-light"
                                        />
                                        <InputError message={errors.password} />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label
                                            htmlFor="password_confirmation"
                                            className="text-scholarly-navy"
                                        >
                                            Confirm password
                                        </Label>
                                        <PasswordInput
                                            id="password_confirmation"
                                            required
                                            tabIndex={4}
                                            autoComplete="new-password"
                                            name="password_confirmation"
                                            placeholder="••••••••"
                                            passwordrules={passwordRules}
                                            className="bg-white text-scholarly-navy placeholder:text-scholarly-slate-light"
                                        />
                                        <InputError
                                            message={
                                                errors.password_confirmation
                                            }
                                        />
                                    </div>

                                    <Button
                                        type="submit"
                                        className="mt-2 w-full bg-scholarly-blue text-white shadow-lg hover:bg-scholarly-blue-dark focus-visible:ring-scholarly-blue"
                                        tabIndex={5}
                                        data-test="register-user-button"
                                    >
                                        {processing && <Spinner />}
                                        Create account{' '}
                                        <ArrowRight className="ml-2 size-4" />
                                    </Button>
                                </>
                            )}
                        </Form>

                        <div className="text-center text-sm text-scholarly-slate">
                            Already have an account?{' '}
                            <TextLink
                                href={login.url()}
                                data-test="login-link"
                                tabIndex={6}
                                className="font-medium text-scholarly-blue hover:underline"
                            >
                                Log in
                            </TextLink>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

Register.layout = {
    title: 'Create an account',
    description: 'Enter your details below to create your account',
};
