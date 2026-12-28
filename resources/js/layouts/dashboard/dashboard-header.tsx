import { Link } from '@inertiajs/react';

import { greeting } from '@/lib/format';
import PageHeader from '@/components/page-header';

export default function DashboardHeader({ firstName }: { firstName: string }) {
    return (
        <PageHeader
            title={
                <>
                    {greeting()}, {firstName}
                </>
            }
            description="Here is your scholarship journey at a glance."
        >
            <Link
                href="/scholarships"
                className="inline-flex items-center gap-2 rounded-xl bg-scholarly-blue px-5 py-3 text-sm font-bold whitespace-nowrap text-white shadow-lg transition hover:bg-scholarly-blue-dark"
            >
                Explore scholarships
            </Link>
        </PageHeader>
    );
}
