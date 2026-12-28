import { Link, usePage } from '@inertiajs/react';

import { dashboardUrlFor } from '@/lib/dashboard-url';
import { login, register } from '@/routes';

import BrandMark from './brand-mark';

const linkClass = 'block hover:text-scholarly-blue';

export default function SiteFooter() {
    const user = usePage().props.auth?.user;

    return (
        <footer
            id="footer"
            className="border-t border-scholarly-border bg-scholarly-surface"
        >
            <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-5 py-14 sm:grid-cols-2 sm:px-8 md:grid-cols-[1.6fr_1fr_1fr] lg:px-10">
                <div>
                    <BrandMark />
                    <p className="mt-5 max-w-xs text-sm leading-6 text-scholarly-slate">
                        Opening doors to a brighter, more equal world through
                        education.
                    </p>
                </div>
                <nav aria-label="Platform">
                    <p className="text-sm font-bold text-scholarly-navy">
                        Platform
                    </p>
                    <div className="mt-5 space-y-3 text-sm text-scholarly-slate">
                        <Link href="/scholarships" className={linkClass}>
                            Find scholarships
                        </Link>
                        <Link href="/mentors" className={linkClass}>
                            Find mentors
                        </Link>
                        <a href="#application" className={linkClass}>
                            Application tools
                        </a>
                        <a href="#resources" className={linkClass}>
                            How it works
                        </a>
                    </div>
                </nav>
                <nav aria-label="Account">
                    <p className="text-sm font-bold text-scholarly-navy">
                        Account
                    </p>
                    <div className="mt-5 space-y-3 text-sm text-scholarly-slate">
                        {user ? (
                            <>
                                <Link
                                    href={dashboardUrlFor(user)}
                                    className={linkClass}
                                >
                                    Dashboard
                                </Link>
                                <Link
                                    href="/settings/profile"
                                    className={linkClass}
                                >
                                    Settings
                                </Link>
                            </>
                        ) : (
                            <>
                                <Link href={login()} className={linkClass}>
                                    Log in
                                </Link>
                                <Link href={register()} className={linkClass}>
                                    Create an account
                                </Link>
                            </>
                        )}
                    </div>
                </nav>
            </div>
            <div className="mx-auto w-full max-w-7xl border-t border-scholarly-border-soft px-5 py-6 text-xs text-scholarly-slate sm:px-8 lg:px-10">
                <p>
                    © {new Date().getFullYear()} Scholarly. All rights reserved.
                </p>
            </div>
        </footer>
    );
}
