import { router } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState } from 'react';

type Filters = { q: string } & Record<string, string | boolean>;

/**
 * A search box and filters whose values live in the address bar.
 *
 * The search runs shortly after typing stops. Changes build on what was last
 * asked for, not on what the server last answered, so a slow response can
 * neither undo a newer filter nor overwrite what is being typed.
 */
export function useSearchFilters<T extends Filters>(
    path: string,
    filters: T,
    defaults: Partial<T> = {},
) {
    const [query, setQuery] = useState(filters.q);
    const requested = useRef(filters);
    const standard = useRef(defaults);

    useEffect(() => {
        // Changed by something other than this search box, such as Back.
        if (filters.q !== requested.current.q) {
            setQuery(filters.q);
        }

        requested.current = filters;
    }, [filters]);

    const applyFilters = useCallback(
        (next: Partial<T>) => {
            requested.current = { ...requested.current, ...next };

            const search = Object.entries(requested.current)
                .filter(
                    ([key, value]) =>
                        value !== '' &&
                        value !== false &&
                        value !== standard.current[key],
                )
                .map(([key, value]) => [key, value === true ? 1 : value]);

            router.get(path, Object.fromEntries(search), {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        },
        [path],
    );

    useEffect(() => {
        if (query === filters.q) {
            return;
        }

        const timer = window.setTimeout(() => {
            applyFilters({ q: query } as Partial<T>);
        }, 350);

        return () => window.clearTimeout(timer);
    }, [applyFilters, filters.q, query]);

    return { query, setQuery, applyFilters };
}
