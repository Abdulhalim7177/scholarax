import { Form, Head, setLayoutProps } from '@inertiajs/react';
import { REGEXP_ONLY_DIGITS } from 'input-otp';
import { useRef, useState } from 'react';
import InputError from '@/components/input-error';
import TextField from '@/components/text-field';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import {
    InputOTP,
    InputOTPGroup,
    InputOTPSlot,
} from '@/components/ui/input-otp';
import { Spinner } from '@/components/ui/spinner';
import { OTP_MAX_LENGTH } from '@/hooks/use-two-factor-auth';
import { login } from '@/routes';
import { store } from '@/routes/two-factor/login';

export default function TwoFactorChallenge() {
    const [usingRecoveryCode, setUsingRecoveryCode] = useState(false);
    const [code, setCode] = useState('');
    const submitButton = useRef<HTMLButtonElement>(null);

    setLayoutProps(
        usingRecoveryCode
            ? {
                  title: 'Use a recovery code',
                  description:
                      'Enter one of the codes you saved when you turned on two-factor authentication. Each code works once.',
              }
            : {
                  title: 'Enter your code',
                  description:
                      'Open your authenticator app and enter the 6-digit code for Scholarly.',
              },
    );

    return (
        <>
            <Head title="Two-factor authentication" />

            <Form
                {...store.form()}
                className="space-y-5"
                resetOnError
                onError={() => setCode('')}
            >
                {({ errors, processing, clearErrors }) => (
                    <>
                        {usingRecoveryCode ? (
                            <TextField
                                label="Recovery code"
                                name="recovery_code"
                                required
                                autoFocus
                                autoComplete="off"
                                autoCapitalize="none"
                                spellCheck={false}
                                error={errors.recovery_code}
                            />
                        ) : (
                            <div className="space-y-2">
                                <InputOTP
                                    name="code"
                                    aria-label="Authentication code"
                                    aria-invalid={Boolean(errors.code)}
                                    aria-describedby="code-error"
                                    maxLength={OTP_MAX_LENGTH}
                                    value={code}
                                    onChange={setCode}
                                    onComplete={() =>
                                        submitButton.current?.click()
                                    }
                                    readOnly={processing}
                                    pattern={REGEXP_ONLY_DIGITS}
                                    autoFocus
                                >
                                    <InputOTPGroup>
                                        {Array.from(
                                            { length: OTP_MAX_LENGTH },
                                            (_, index) => (
                                                <InputOTPSlot
                                                    key={index}
                                                    index={index}
                                                    className="size-12 text-lg font-semibold"
                                                />
                                            ),
                                        )}
                                    </InputOTPGroup>
                                </InputOTP>
                                <InputError
                                    id="code-error"
                                    role="alert"
                                    message={errors.code}
                                />
                            </div>
                        )}

                        <Button
                            ref={submitButton}
                            type="submit"
                            className="h-11 w-full"
                            disabled={processing}
                        >
                            {processing && <Spinner />}
                            Log in
                        </Button>

                        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                            <button
                                type="button"
                                className="cursor-pointer font-medium text-scholarly-blue underline underline-offset-4"
                                onClick={() => {
                                    setUsingRecoveryCode(!usingRecoveryCode);
                                    setCode('');
                                    clearErrors();
                                }}
                            >
                                {usingRecoveryCode
                                    ? 'Use your authenticator app'
                                    : 'Use a recovery code'}
                            </button>
                            <TextLink
                                href={login()}
                                className="text-scholarly-slate"
                            >
                                Back to log in
                            </TextLink>
                        </div>
                    </>
                )}
            </Form>
        </>
    );
}
