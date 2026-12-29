import { Link, Text, View } from '@react-pdf/renderer';
import type { ReactNode } from 'react';

import type { DocumentStyle, FontName } from '@/types/builder';

/** The styling every part of a page draws from. */
export type Theme = DocumentStyle & {
    families: FontName[];
    /** Horizontal and vertical page margins, in points. */
    margin: { x: number; y: number };
};

const margins = {
    compact: { x: 38, y: 36 },
    normal: { x: 50, y: 48 },
    wide: { x: 66, y: 62 },
};

export function themeOf(style: DocumentStyle, families: FontName[]): Theme {
    return { ...style, families, margin: margins[style.margins] };
}

/** Mix a colour with white. */
export function tint(color: string, amount: number): string {
    const channels = [1, 3, 5].map((start) => {
        const channel = parseInt(color.slice(start, start + 2), 16);

        return Math.round(255 - (255 - channel) * amount)
            .toString(16)
            .padStart(2, '0');
    });

    return `#${channels.join('')}`;
}

export function paragraphsOf(text: string): string[] {
    return text
        .split(/\n\s*\n/)
        .map((paragraph) => paragraph.trim())
        .filter(Boolean);
}

/**
 * The heading of a section. It moves to the next page rather than staying
 * behind without any of its text.
 */
export function SectionHeading({
    theme,
    children,
    first = false,
}: {
    theme: Theme;
    children: string;
    first?: boolean;
}) {
    const size = theme.fontSize * 1.18;
    const shared = {
        marginTop: first ? 0 : theme.fontSize * 1.35,
        marginBottom: theme.fontSize * 0.5,
    };
    const text = {
        fontSize: size,
        fontWeight: 700,
        color: theme.accentColor,
        lineHeight: 1.25,
    } as const;
    const presence = theme.fontSize * 5;

    switch (theme.headingStyle) {
        case 'ruled':
            return (
                <View
                    wrap={false}
                    minPresenceAhead={presence}
                    style={{
                        ...shared,
                        borderBottomWidth: 0.75,
                        borderBottomColor: theme.accentColor,
                        paddingBottom: 2,
                    }}
                >
                    <Text style={text}>{children}</Text>
                </View>
            );
        case 'bar':
            return (
                <View
                    wrap={false}
                    minPresenceAhead={presence}
                    style={{
                        ...shared,
                        borderLeftWidth: 3,
                        borderLeftColor: theme.accentColor,
                        paddingLeft: 7,
                    }}
                >
                    <Text style={text}>{children}</Text>
                </View>
            );
        case 'shaded':
            return (
                <View
                    wrap={false}
                    minPresenceAhead={presence}
                    style={{
                        ...shared,
                        backgroundColor: tint(theme.accentColor, 0.1),
                        paddingVertical: 3,
                        paddingHorizontal: 7,
                    }}
                >
                    <Text style={text}>{children}</Text>
                </View>
            );
        default:
            return (
                <View wrap={false} minPresenceAhead={presence} style={shared}>
                    <Text style={text}>{children}</Text>
                </View>
            );
    }
}

/** Running text, one block per paragraph so that pages can break between. */
export function proseBlocks(text: string, gap: number): ReactNode[] {
    return paragraphsOf(text).map((paragraph, index) => (
        <Text
            key={index}
            orphans={2}
            widows={2}
            style={{ marginTop: index === 0 ? 0 : gap }}
        >
            {paragraph}
        </Text>
    ));
}

/** One bullet point per line, ignoring any bullet the student typed. */
export function bulletBlocks(text: string, theme: Theme): ReactNode[] {
    return text
        .split('\n')
        .map((line) => line.replace(/^\s*[-–•*]\s+/, '').trim())
        .filter(Boolean)
        .map((line, index) => (
            <View
                key={index}
                // Only a long point may continue on the next page.
                wrap={line.length > 160}
                style={{ flexDirection: 'row', marginTop: 1.5 }}
            >
                <Text
                    style={{
                        width: theme.fontSize * 1.1,
                        color: theme.accentColor,
                    }}
                >
                    •
                </Text>
                <Text orphans={2} widows={2} style={{ flex: 1 }}>
                    {line}
                </Text>
            </View>
        ));
}

export function PageLink({
    href,
    color,
    children,
}: {
    href: string;
    color: string;
    children: string;
}) {
    return (
        <Link src={href} style={{ color, textDecoration: 'none' }}>
            {children}
        </Link>
    );
}

/**
 * The page number, shown only when there is more than one page.
 *
 * The box makes a new text for every page. The PDF library multiplies the line
 * height again each time it reuses one, which pushes it off the page.
 */
export function PageNumber({ theme, name }: { theme: Theme; name: string }) {
    return (
        <View
            fixed
            style={{
                position: 'absolute',
                bottom: theme.margin.y * 0.4,
                left: theme.margin.x,
                right: theme.margin.x,
                height: 12,
            }}
            // The types leave out the total, which is given all the same.
            render={({
                pageNumber,
                totalPages = 0,
            }: {
                pageNumber: number;
                totalPages?: number;
            }) => (
                <Text
                    style={{
                        textAlign: 'right',
                        fontSize: 8,
                        lineHeight: 1.2,
                        color: '#5b6670',
                    }}
                >
                    {totalPages > 1
                        ? `${name}, ${pageNumber} / ${totalPages}`
                        : ''}
                </Text>
            )}
        />
    );
}
