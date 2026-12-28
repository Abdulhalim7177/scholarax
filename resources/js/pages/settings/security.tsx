import { Form, Head } from '@inertiajs/react';
import { useRef } from 'react';
import SecurityController from '@/actions/App/Http/Controllers/Settings/SecurityController';
import Heading from '@/components/heading';
import TextField from '@/components/text-field';
import { Button } from '@/components/ui/button';
import { describePasswordRules } from '@/lib/password-rules';
import { edit } from '@/routes/security';
import type { Props as ManagePasskeysProps } from '@/components/manage-passkeys';
import ManagePasskeys from '@/components/manage-passkeys';
import type { Props as ManageTwoFactorProps } from '@/components/manage-two-factor';
import ManageTwoFactor from '@/components/manage-two-factor';

// oxfmt-ignore
type Props = {
    passwordRules: string;
} & ManagePasskeysProps &
    ManageTwoFactorProps;

export default function Security(props: Props) {
    const passwordInput = useRef<HTMLInputElement>(null);
    const currentPasswordInput = useRef<HTMLInputElement>(null);

    return (
        <>
            <Head title="Security settings" />

            <h1 className="sr-only">Security settings</h1>

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="Password"
                    description="Changing it logs you out on every other device."
                />

                <Form
                    {...SecurityController.update.form()}
                    options={{
                        preserveScroll: true,
                    }}
                    resetOnError={[
                        'password',
                        'password_confirmation',
                        'current_password',
                    ]}
                    resetOnSuccess
                    onError={(errors) => {
                        if (errors.password) {
                            passwordInput.current?.focus();
                        }

                        if (errors.current_password) {
                            currentPasswordInput.current?.focus();
                        }
                    }}
                    className="max-w-md space-y-5"
                >
                    {({ errors, processing }) => (
                        <>
                            <TextField
                                label="Current password"
                                name="current_password"
                                type="password"
                                required
                                ref={currentPasswordInput}
                                autoComplete="current-password"
                                error={errors.current_password}
                            />
                            <TextField
                                label="New password"
                                name="password"
                                type="password"
                                required
                                ref={passwordInput}
                                autoComplete="new-password"
                                passwordrules={props.passwordRules}
                                hint={describePasswordRules(
                                    props.passwordRules,
                                )}
                                error={errors.password}
                            />
                            <TextField
                                label="Confirm new password"
                                name="password_confirmation"
                                type="password"
                                required
                                autoComplete="new-password"
                                passwordrules={props.passwordRules}
                                error={errors.password_confirmation}
                            />

                            <div className="flex items-center gap-4">
                                <Button
                                    disabled={processing}
                                    data-test="update-password-button"
                                >
                                    Change password
                                </Button>
                            </div>
                        </>
                    )}
                </Form>
            </div>

            <ManageTwoFactor
                canManageTwoFactor={props.canManageTwoFactor}
                requiresConfirmation={props.requiresConfirmation}
                twoFactorEnabled={props.twoFactorEnabled}
            />

            <ManagePasskeys
                canManagePasskeys={props.canManagePasskeys}
                passkeys={props.passkeys}
            />
        </>
    );
}

Security.layout = {
    breadcrumbs: [
        {
            title: 'Security settings',
            href: edit(),
        },
    ],
};
