import { Search, SlidersHorizontal } from 'lucide-react';
import PageHeader from '@/components/page-header';

type ScholarshipsHeaderProps = {
    query: string;
    onQueryChange: (value: string) => void;
    onOpenFilters: () => void;
};

export default function ScholarshipsHeader({
    query,
    onQueryChange,
    onOpenFilters,
}: ScholarshipsHeaderProps) {
    return (
        <PageHeader
            title="Find scholarships"
            description="Discover funding opportunities matched to your goals, field, and study plans."
        >
            <div className="flex w-full gap-2 md:w-80 lg:w-96">
                <label className="relative block flex-1">
                    <span className="sr-only">Search scholarships</span>
                    <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-scholarly-slate-light" />
                    <input
                        value={query}
                        onChange={(event) => onQueryChange(event.target.value)}
                        placeholder="Search by scholarship, country, or field"
                        className="h-12 w-full rounded-xl border border-scholarly-border bg-scholarly-surface pr-4 pl-11 text-sm text-scholarly-navy transition outline-none placeholder:text-scholarly-slate-light focus:border-scholarly-blue focus:ring-4 focus:ring-scholarly-blue-soft"
                    />
                </label>
                <button
                    type="button"
                    onClick={onOpenFilters}
                    className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl border border-scholarly-border bg-scholarly-surface px-4 text-sm font-semibold whitespace-nowrap text-scholarly-navy transition hover:border-scholarly-blue hover:text-scholarly-blue lg:hidden"
                >
                    <SlidersHorizontal className="size-4" />
                    Filters
                </button>
            </div>
        </PageHeader>
    );
}
