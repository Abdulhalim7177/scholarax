export function relativeTime(value: string | null): string {
    if (!value) {
        return '—';
    }

    const date = new Date(value);
    const minutes = Math.round((Date.now() - date.getTime()) / 60_000);

    if (minutes < 1) {
        return 'Just now';
    }

    if (minutes < 60) {
        return `${minutes}m ago`;
    }

    const hours = Math.round(minutes / 60);

    if (hours < 24) {
        return `${hours}h ago`;
    }

    const days = Math.round(hours / 24);

    if (days < 30) {
        return `${days}d ago`;
    }

    return date.toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

/**
 * Label a session day in the viewer's own time zone.
 */
export function sessionDay(value: string): string {
    const date = new Date(value);
    const startOfDay = (day: Date) =>
        new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime();
    const days = Math.round(
        (startOfDay(date) - startOfDay(new Date())) / 86_400_000,
    );

    if (days === 0) {
        return 'Today';
    }

    if (days === 1) {
        return 'Tomorrow';
    }

    if (days === -1) {
        return 'Yesterday';
    }

    return date.toLocaleDateString(undefined, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
    });
}

/**
 * Format a time in the viewer's own time zone.
 */
export function localTime(value: string): string {
    return new Date(value).toLocaleTimeString(undefined, {
        hour: 'numeric',
        minute: '2-digit',
    });
}

/**
 * Convert a datetime-local value, which has no offset, to an absolute time.
 */
export function localInputToIso(value: string): string {
    const date = new Date(value);

    return value === '' || Number.isNaN(date.getTime())
        ? value
        : date.toISOString();
}

/**
 * Greet the viewer according to their local time of day.
 */
export function greeting(): string {
    const hour = new Date().getHours();

    if (hour < 12) {
        return 'Good morning';
    }

    return hour < 18 ? 'Good afternoon' : 'Good evening';
}

/**
 * Get a person's first name, skipping titles such as "Dr."
 */
export function firstNameOf(name: string): string {
    const parts = name.split(' ').filter(Boolean);

    return (
        parts.find((part) => !/^(dr|prof|mr|mrs|ms|mx)\.?$/i.test(part)) ??
        parts[0] ??
        ''
    );
}
