import { Bookmark, CalendarDays, MapPin } from 'lucide-react';
import { Link } from '@inertiajs/react';

import ListingCheck from '@/components/listing-check';
import type { ScholarshipSummary } from '@/types/domain';

type ScholarshipCardProps = {
    scholarship: ScholarshipSummary;
    onToggleSaved: (scholarship: ScholarshipSummary) => void;
};

const flagFor = (code: string) => {
    if (code === 'EU') {
        return '🇪🇺';
    }

    if (code.length !== 2) {
        return '🌍';
    }

    return String.fromCodePoint(
        ...code
            .toUpperCase()
            .split('')
            .map((character) => 0x1f1e6 + character.charCodeAt(0) - 65),
    );
};

export default function ScholarshipCard({
    scholarship,
    onToggleSaved,
}: ScholarshipCardProps) {
    const saved = scholarship.saved;
    const daysLeft = scholarship.daysLeft ?? Number.MAX_SAFE_INTEGER;

    return (
        <article
            className={`relative flex h-full flex-col rounded-2xl border bg-scholarly-surface p-5 transition ${scholarship.featured ? 'border-scholarly-blue' : 'border-scholarly-border hover:border-scholarly-border-strong'}`}
        >
            <div className="flex items-start justify-between gap-4">
                <div
                    className="flex size-12 items-center justify-center rounded-xl bg-scholarly-blue-soft text-2xl"
                    aria-hidden="true"
                >
                    {flagFor(scholarship.countryCode)}
                </div>
                <button
                    type="button"
                    onClick={() => onToggleSaved(scholarship)}
                    aria-label={
                        saved
                            ? `Remove ${scholarship.title} from saved scholarships`
                            : `Save ${scholarship.title}`
                    }
                    className={`rounded-lg p-2 transition ${saved ? 'bg-scholarly-gold-soft text-scholarly-gold-dark' : 'text-scholarly-slate-light hover:bg-scholarly-blue-soft hover:text-scholarly-blue'}`}
                >
                    <Bookmark
                        className={`size-5 ${saved ? 'fill-current' : ''}`}
                    />
                </button>
            </div>
            <div className="mt-5">
                {scholarship.featured && (
                    <p className="mb-2 w-fit rounded-md bg-scholarly-blue-soft px-2 py-1 text-xs font-semibold text-scholarly-blue">
                        Recommended for you
                    </p>
                )}
                <p className="text-xs font-semibold text-scholarly-slate">
                    {scholarship.provider}
                </p>
                <h2 className="mt-1 text-lg leading-7 font-bold tracking-[-0.02em] text-scholarly-navy">
                    {scholarship.title}
                </h2>
                <p className="mt-2 line-clamp-2 text-sm leading-5 text-scholarly-slate">
                    {scholarship.description}
                </p>
            </div>
            <div className="mt-auto pt-5">
                <div className="space-y-2 border-t border-scholarly-border-soft pt-4 text-xs text-scholarly-slate">
                    <span className="flex items-center gap-2">
                        <MapPin className="size-3.5 text-scholarly-blue" />
                        {scholarship.country}
                    </span>
                    <span className="flex items-center gap-2">
                        <CalendarDays className="size-3.5 text-scholarly-blue" />
                        {scholarship.level}, {scholarship.field.toLowerCase()}
                    </span>
                </div>
            </div>
            <ListingCheck check={scholarship.check} className="mt-3" />
            <div className="mt-4 flex items-center justify-between gap-3">
                <span className="w-fit shrink-0 rounded-full bg-scholarly-teal-soft px-2.5 py-1 text-xs font-bold whitespace-nowrap text-scholarly-teal-dark">
                    {scholarship.funding}
                </span>
                <span
                    className={`text-xs font-semibold ${daysLeft <= 14 ? 'text-scholarly-coral-dark' : 'text-scholarly-slate'}`}
                >
                    {scholarship.deadlineLabel}
                </span>
            </div>
            <Link
                href={`/scholarships/${scholarship.slug}`}
                className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-scholarly-blue px-4 text-sm font-bold whitespace-nowrap text-scholarly-blue transition hover:bg-scholarly-blue hover:text-white"
            >
                View scholarship
            </Link>
        </article>
    );
}
