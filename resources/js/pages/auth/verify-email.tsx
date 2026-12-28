import { Form, Head, Link } from '@inertiajs/react';
import StatusMessage from '@/components/status-message';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { logout } from '@/routes';
import { edit } from '@/routes/profile';
import { send } from '@/routes/verification';

type Props = {
    email: string;
    status?: string;
};

export default function VerifyEmail({ email, status }: Props) {
    return (
        <>
            <Head title="Verify your email" />

            {status === 'verification-link-sent' && (
                <StatusMessage>
                    We’ve sent a new link. It can take a minute to arrive.
                </StatusMessage>
            )}

            <p className="text-sm leading-6 text-scholarly-slate">
                The link was sent to{' '}
                <strong className="font-semibold break-all text-scholarly-navy">
                    {email}
                </strong>
                . If you can’t find it, check your spam folder. Wrong address?{' '}
                <TextLink href={edit()} className="text-scholarly-blue">
                    Change it
                </TextLink>
            </p>

            <Form {...send.form()}>
                {({ processing, errors }) => (
                    <div className="space-y-2">
                        <Button
                            type="submit"
                            className="h-11 w-full"
                            disabled={processing}
                        >
                            {processing && <Spinner />}
                            Send another link
                        </Button>
                        {errors.email && (
                            <p
                                role="alert"
                                className="text-sm text-scholarly-coral-dark"
                            >
                                {errors.email}
                            </p>
                        )}
                    </div>
                )}
            </Form>

            <Link
                href={logout()}
                as="button"
                className="mx-auto block cursor-pointer text-sm font-medium text-scholarly-slate underline underline-offset-4 hover:text-scholarly-navy"
            >
                Log out
            </Link>
        </>
    );
}

VerifyEmail.layout = {
    title: 'Verify your email',
    description: 'Open the link we emailed you to finish setting up.',
};
