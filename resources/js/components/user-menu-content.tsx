import { Link, router } from '@inertiajs/react';
import { LogOut, Settings } from 'lucide-react';
import type { MouseEvent } from 'react';

import { confirmAction } from '@/components/confirm-dialog';
import {
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { UserInfo } from '@/components/user-info';
import { useMobileNavigation } from '@/hooks/use-mobile-navigation';
import { purgeDrafts, saveOpenEditors } from '@/lib/builder/draft-storage';
import { logout } from '@/routes';
import { edit } from '@/routes/profile';
import type { User } from '@/types';

type Props = {
    user: User;
};

export function UserMenuContent({ user }: Props) {
    const cleanup = useMobileNavigation();

    const handleLogout = async (event: MouseEvent) => {
        // Unsaved writing is saved first, as nothing of it may stay behind.
        event.preventDefault();

        if (
            (await saveOpenEditors()) ||
            (await confirmAction({
                title: 'Log out and lose your last changes?',
                description:
                    'The document you are editing could not be saved. Copy your last changes somewhere safe, or stay and try again.',
                confirmLabel: 'Log out',
            }))
        ) {
            cleanup();
            router.flushAll();
            router.visit(logout(), {
                onSuccess: () => purgeDrafts(null),
            });
        }
    };

    return (
        <>
            <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                    <UserInfo user={user} showEmail={true} />
                </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
                <DropdownMenuItem asChild>
                    <Link
                        className="block w-full cursor-pointer"
                        href={edit()}
                        prefetch
                        onClick={cleanup}
                    >
                        <Settings className="mr-2" />
                        Settings
                    </Link>
                </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
                <Link
                    className="block w-full cursor-pointer"
                    href={logout()}
                    as="button"
                    onClick={(event) => void handleLogout(event)}
                    data-test="logout-button"
                >
                    <LogOut className="mr-2" />
                    Log out
                </Link>
            </DropdownMenuItem>
        </>
    );
}
