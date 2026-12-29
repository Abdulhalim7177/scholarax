import { CircleAlert, CircleCheck } from 'lucide-react';

import type { ListingCheck as Check } from '@/types/domain';

/** One line saying whether a listing's details can be relied on. */
export default function ListingCheck({
    check,
    className = '',
}: {
    check: Check;
    className?: string;
}) {
    const needsCare = check.isStale || check.linkProblem;
    const Icon = needsCare ? CircleAlert : CircleCheck;

    return (
        <span
            className={`inline-flex items-center gap-1.5 text-xs ${needsCare ? 'text-scholarly-gold-dark' : 'text-scholarly-teal-dark'} ${className}`}
        >
            <Icon className="size-3.5 shrink-0" aria-hidden />
            {needsCare
                ? 'Confirm details on the official site'
                : `Checked ${check.checkedOn}`}
        </span>
    );
}
