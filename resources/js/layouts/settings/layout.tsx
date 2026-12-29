import { Link } from '@inertiajs/react';
import type { PropsWithChildren } from 'react';
import PageHeader from '@/components/page-header';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn, toUrl } from '@/lib/utils';
import { edit as editAppearance } from '@/routes/appearance';
import { edit } from '@/routes/profile';
import { edit as editSecurity } from '@/routes/security';
import { index as teamsIndex } from '@/routes/teams';
import type { NavItem } from '@/types';

const sidebarNavItems: NavItem[] = [
    {
        title: 'Profile',
        href: edit(),
        icon: null,
    },
    {
        title: 'Security',
        href: editSecurity(),
        icon: null,
    },
    {
        title: 'Teams',
        href: teamsIndex(),
        icon: null,
    },
    {
        title: 'Emails',
        href: '/settings/emails',
        icon: null,
    },
    {
        title: 'Appearance',
        href: editAppearance(),
        icon: null,
    },
];

export default function SettingsLayout({ children }: PropsWithChildren) {
    const { isCurrentOrParentUrl } = useCurrentUrl();

    return (
        <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6 lg:p-8">
            <div className="mx-auto max-w-5xl">
                <PageHeader
                    title="Settings"
                    description="Your account, sign-in and display preferences."
                />
                <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-10">
                    <nav
                        aria-label="Settings"
                        className="flex gap-1 overflow-x-auto lg:flex-col"
                    >
                        {sidebarNavItems.map((item) => {
                            const active = isCurrentOrParentUrl(item.href);

                            return (
                                <Link
                                    key={toUrl(item.href)}
                                    href={item.href}
                                    aria-current={active ? 'page' : undefined}
                                    className={cn(
                                        'rounded-lg px-3 py-2 text-sm font-semibold whitespace-nowrap transition',
                                        active
                                            ? 'bg-scholarly-blue-soft text-scholarly-blue'
                                            : 'text-scholarly-slate hover:bg-scholarly-surface hover:text-scholarly-navy',
                                    )}
                                >
                                    {item.title}
                                </Link>
                            );
                        })}
                    </nav>
                    <section className="min-w-0 space-y-10 rounded-2xl border border-scholarly-border bg-scholarly-surface p-5 sm:p-8">
                        {children}
                    </section>
                </div>
            </div>
        </div>
    );
}
