import type { ReactNode } from 'react';

type Props = {
    title: ReactNode;
    description?: ReactNode;
    /** A link back to the parent page, shown above the title. */
    back?: ReactNode;
    /** Buttons, links or a search field that act on the whole page. */
    children?: ReactNode;
};

/**
 * The title block every signed-in page opens with.
 */
export default function PageHeader({
    title,
    description,
    back,
    children,
}: Props) {
    return (
        <header>
            {back && <div className="mb-3">{back}</div>}
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-8">
                <div className="min-w-0">
                    <h1 className="font-display text-3xl leading-tight tracking-[-0.02em] text-balance text-scholarly-navy sm:text-4xl">
                        {title}
                    </h1>
                    {description && (
                        <p className="mt-1.5 max-w-[62ch] text-sm leading-6 text-scholarly-slate">
                            {description}
                        </p>
                    )}
                </div>
                {children && (
                    <div className="flex flex-wrap items-center gap-2 md:shrink-0 md:justify-end">
                        {children}
                    </div>
                )}
            </div>
        </header>
    );
}
