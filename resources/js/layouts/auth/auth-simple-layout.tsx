import { Link } from '@inertiajs/react';

import BrandMark from '@/layouts/home_page/brand-mark';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

/**
 * The frame every account page shares: form on one side, the brand
 * on the other. The brand side is dropped on small screens.
 */
export default function AuthSimpleLayout({
    title,
    description,
    children,
}: AuthLayoutProps) {
    return (
        <div className="grid min-h-svh bg-scholarly-surface text-scholarly-navy lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
            <main className="flex flex-col px-5 py-6 sm:px-10">
                <Link
                    href={home()}
                    aria-label="Scholarly home"
                    className="w-fit"
                >
                    <BrandMark />
                </Link>
                <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
                    <h1 className="font-display text-4xl leading-tight tracking-[-0.02em]">
                        {title}
                    </h1>
                    {description && (
                        <p className="mt-2 text-sm leading-6 text-scholarly-slate">
                            {description}
                        </p>
                    )}
                    <div className="mt-8 space-y-6">{children}</div>
                </div>
            </main>
            <aside className="hidden flex-col justify-end bg-scholarly-rail p-14 text-white lg:flex">
                <p className="max-w-md font-display text-5xl leading-[1.08] tracking-[-0.02em]">
                    Find scholarships. Build your future.
                </p>
                <p className="mt-6 max-w-sm leading-7 text-scholarly-navy-muted">
                    Match with funding, keep every deadline and document in one
                    place, and get feedback from mentors who have done it.
                </p>
            </aside>
        </div>
    );
}
