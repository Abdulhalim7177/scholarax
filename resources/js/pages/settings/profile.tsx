import { Head, useForm, usePage } from '@inertiajs/react';
import { Link } from '@inertiajs/react';
import DeleteUser from '@/components/delete-user';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { edit, update } from '@/routes/profile';
import type { Auth } from '@/types';
import { send } from '@/routes/verification';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

type PageProps = {
    auth: Auth;
};

export default function Profile({
    mustVerifyEmail,
    status,
}: {
    mustVerifyEmail: boolean;
    status?: string;
}) {
    const { auth } = usePage<PageProps>().props;

    const form = useForm({
        name: auth.user.name,
        email: auth.user.email,
        avatar: null as File | null,
    });

    const onSubmit = () => {
        // PHP only reads uploads from POST, so the method travels in the body.
        form.transform((data) => ({
            ...data,
            _method: 'patch',
            avatar: data.avatar ?? undefined,
        }));
        form.post(update.url(), {
            preserveScroll: true,
            onSuccess: () => {
                form.reset('avatar');
            },
        });
    };

    return (
        <>
            <Head title="Profile settings" />

            <h1 className="sr-only">Profile settings</h1>

            <div className="space-y-8">
                <Heading
                    variant="small"
                    title="Profile"
                    description="Manage your account details and profile picture"
                />

                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        onSubmit();
                    }}
                    className="space-y-6"
                >
                    <div className="space-y-6">
                        <div>
                            <div className="flex items-center gap-5">
                                <Avatar className="size-20 rounded-full border-2 border-border bg-muted">
                                    {auth.user.avatar_url ? (
                                        <AvatarImage
                                            src={auth.user.avatar_url}
                                            alt={auth.user.name}
                                            className="size-20 rounded-full object-cover"
                                        />
                                    ) : null}
                                    <AvatarFallback className="text-xl">
                                        {auth.user.name.charAt(0).toUpperCase()}
                                    </AvatarFallback>
                                </Avatar>

                                <input
                                    id="avatar"
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp"
                                    name="avatar"
                                    className="sr-only"
                                    onChange={(event) => {
                                        const file =
                                            event.target.files?.[0] ?? null;
                                        form.setData('avatar', file);
                                    }}
                                />

                                <label
                                    htmlFor="avatar"
                                    className="cursor-pointer rounded-md focus-within:ring-2"
                                >
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        type="button"
                                        asChild
                                    >
                                        <span>Change photo</span>
                                    </Button>
                                </label>
                            </div>
                            <p className="mt-2 text-xs text-muted-foreground">
                                {form.data.avatar
                                    ? `${form.data.avatar.name} selected. Save changes to use it.`
                                    : 'JPG, PNG or WebP up to 2 MB'}
                            </p>
                            <InputError
                                className="mt-2"
                                message={form.errors.avatar}
                            />
                        </div>

                        <div className="max-w-md">
                            <div className="space-y-6">
                                <div className="grid gap-2">
                                    <Label htmlFor="name">Full name</Label>
                                    <Input
                                        id="name"
                                        className="mt-1 block w-full"
                                        value={form.data.name}
                                        onChange={(e) =>
                                            form.setData('name', e.target.value)
                                        }
                                        name="name"
                                        required
                                        autoComplete="name"
                                        placeholder="Jane Doe"
                                    />
                                    <InputError
                                        className="mt-2"
                                        message={
                                            form.errors.name as
                                                | string
                                                | undefined
                                        }
                                    />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="email">Email address</Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        className="mt-1 block w-full"
                                        value={form.data.email}
                                        onChange={(e) =>
                                            form.setData(
                                                'email',
                                                e.target.value,
                                            )
                                        }
                                        name="email"
                                        required
                                        autoComplete="username"
                                        placeholder="email@example.com"
                                    />
                                    <InputError
                                        className="mt-2"
                                        message={
                                            form.errors.email as
                                                | string
                                                | undefined
                                        }
                                    />
                                </div>

                                {mustVerifyEmail &&
                                    auth.user.email_verified_at === null && (
                                        <div>
                                            <p className="-mt-4 text-sm text-muted-foreground">
                                                Your email address is
                                                unverified.{' '}
                                                <Link
                                                    href={send()}
                                                    as="button"
                                                    className="text-foreground underline decoration-neutral-300 underline-offset-4 transition-colors duration-300 ease-out hover:decoration-current! dark:decoration-neutral-500"
                                                >
                                                    Click here to re-send the
                                                    verification email.
                                                </Link>
                                            </p>

                                            {status ===
                                                'verification-link-sent' && (
                                                <div className="mt-2 text-sm font-medium text-scholarly-teal-dark">
                                                    A new verification link has
                                                    been sent to your email
                                                    address.
                                                </div>
                                            )}
                                        </div>
                                    )}

                                <div className="flex items-center gap-4">
                                    <Button
                                        type="submit"
                                        disabled={
                                            form.processing || !form.isDirty
                                        }
                                        data-test="update-profile-button"
                                        className="bg-scholarly-blue text-white hover:bg-scholarly-blue-dark focus-visible:ring-scholarly-blue"
                                    >
                                        Save changes
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                </form>

                <DeleteUser />
            </div>
        </>
    );
}

Profile.layout = {
    breadcrumbs: [
        {
            title: 'Profile settings',
            href: edit(),
        },
    ],
};
