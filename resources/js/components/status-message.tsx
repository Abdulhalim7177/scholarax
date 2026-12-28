import type { ReactNode } from 'react';

/**
 * Confirmation of something the server just did, announced when it appears.
 */
export default function StatusMessage({ children }: { children: ReactNode }) {
    return (
        <p
            role="status"
            className="rounded-xl bg-scholarly-teal-soft px-4 py-3 text-sm leading-6 font-medium text-scholarly-teal-dark"
        >
            {children}
        </p>
    );
}
