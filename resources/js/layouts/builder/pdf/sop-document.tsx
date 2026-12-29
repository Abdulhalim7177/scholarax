import { Document, Page, Text, View } from '@react-pdf/renderer';
import type { ReactNode } from 'react';

import { textOf } from '@/lib/builder/fields';
import type { PrintableDocument } from '@/types/builder';
import {
    PageNumber,
    paragraphsOf,
    proseBlocks,
    SectionHeading,
} from './blocks';
import type { Theme } from './blocks';

type Props = { source: PrintableDocument; theme: Theme };

function Header({ source, theme }: Props) {
    const heading = textOf(source.details.heading) || 'Statement of purpose';
    const target = [
        textOf(source.details.programme),
        textOf(source.details.university),
    ]
        .filter(Boolean)
        .join(', ');

    switch (source.design.layout) {
        case 'career':
            return (
                <View style={{ marginBottom: 20 }}>
                    <View
                        style={{
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            borderTopWidth: 3,
                            borderTopColor: theme.accentColor,
                            paddingTop: 9,
                        }}
                    >
                        <Text style={{ fontWeight: 700, flex: 1 }}>
                            {source.ownerName}
                        </Text>
                        <Text style={{ flex: 1, textAlign: 'right' }}>
                            {target}
                        </Text>
                    </View>
                    <Text
                        style={{
                            marginTop: 24,
                            fontSize: theme.fontSize * 1.75,
                            fontWeight: 700,
                            lineHeight: 1.25,
                            color: theme.accentColor,
                        }}
                    >
                        {heading}
                    </Text>
                </View>
            );
        case 'research':
            return (
                <View
                    style={{
                        marginBottom: 16,
                        paddingBottom: 9,
                        borderBottomWidth: 0.75,
                        borderBottomColor: theme.accentColor,
                    }}
                >
                    <Text
                        style={{
                            fontSize: theme.fontSize * 1.6,
                            fontWeight: 700,
                            lineHeight: 1.25,
                        }}
                    >
                        {heading}
                    </Text>
                    <Text style={{ marginTop: 3 }}>{source.ownerName}</Text>
                    {target !== '' && (
                        <Text style={{ color: theme.accentColor }}>
                            {target}
                        </Text>
                    )}
                </View>
            );
        default:
            return (
                <View style={{ marginBottom: 22, alignItems: 'center' }}>
                    <Text
                        style={{
                            fontSize: theme.fontSize * 1.9,
                            lineHeight: 1.2,
                            textAlign: 'center',
                            color: theme.accentColor,
                        }}
                    >
                        {heading}
                    </Text>
                    <Text style={{ marginTop: 5, textAlign: 'center' }}>
                        {source.ownerName}
                    </Text>
                    {target !== '' && (
                        <Text
                            style={{ fontStyle: 'italic', textAlign: 'center' }}
                        >
                            {target}
                        </Text>
                    )}
                </View>
            );
    }
}

/** Print the statement as one text, with headings only where they belong. */
function bodyBlocks({ source, theme }: Props): ReactNode[] {
    const sections = source.sections.filter(
        (section) => section.isVisible && section.content.trim() !== '',
    );

    if (theme.showHeadings) {
        return sections.flatMap((section, index) => [
            <SectionHeading key={section.key} theme={theme} first={index === 0}>
                {section.title}
            </SectionHeading>,
            ...proseBlocks(section.content, theme.fontSize * 0.7).map(
                (block, position) => (
                    <View key={`${section.key}-${position}`}>{block}</View>
                ),
            ),
        ]);
    }

    return sections
        .flatMap((section) => paragraphsOf(section.content))
        .map((paragraph, index) => (
            <Text
                key={index}
                orphans={2}
                widows={2}
                style={{ marginTop: index === 0 ? 0 : theme.fontSize * 0.75 }}
            >
                {paragraph}
            </Text>
        ));
}

export default function SopDocument({ source, theme }: Props) {
    return (
        <Document
            title={source.title}
            author={source.ownerName}
            creator=""
            producer=""
        >
            <Page
                size="A4"
                style={{
                    fontFamily: theme.families,
                    fontSize: theme.fontSize,
                    lineHeight: theme.lineSpacing,
                    color: theme.textColor,
                    // Statements read better with more air than a CV.
                    paddingVertical: theme.margin.y * 1.25,
                    paddingHorizontal: theme.margin.x * 1.25,
                }}
            >
                <Header source={source} theme={theme} />
                {bodyBlocks({ source, theme })}
                <PageNumber theme={theme} name={source.ownerName} />
            </Page>
        </Document>
    );
}
