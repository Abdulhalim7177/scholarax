import { Text, View } from '@react-pdf/renderer';
import type { ReactNode } from 'react';

import {
    formatMonth,
    formatPeriod,
    shortAddress,
    textOf,
    webAddress,
} from '@/lib/builder/fields';
import type { BuilderEntry, BuilderSection } from '@/types/builder';
import { bulletBlocks, PageLink, proseBlocks, SectionHeading } from './blocks';
import type { Theme } from './blocks';

const languageLevels: Record<string, string> = {
    native: 'Native',
    c2: 'C2, proficient',
    c1: 'C1, advanced',
    b2: 'B2, upper intermediate',
    b1: 'B1, intermediate',
    a2: 'A2, elementary',
    a1: 'A1, beginner',
};

const publicationStatus: Record<string, string> = {
    accepted: 'Accepted',
    'under-review': 'Under review',
    'in-preparation': 'In preparation',
};

const employmentTypes: Record<string, string> = {
    'full-time': 'Full-time',
    'part-time': 'Part-time',
    contract: 'Contract',
    internship: 'Internship',
    freelance: 'Freelance',
    'national-service': 'National service',
};

/** What one entry prints, whichever section it comes from. */
type PrintedEntry = {
    title: string;
    subtitle?: string;
    date?: string;
    notes?: string[];
    link?: string;
    prose?: string;
    bullets?: string[];
};

const list = (...parts: string[]): string => parts.filter(Boolean).join(', ');
const labelled = (label: string, value: string): string =>
    value && `${label}: ${value}`;

function printed(type: string, entry: BuilderEntry): PrintedEntry {
    const get = (name: string): string => textOf(entry[name]);
    const date = formatPeriod(entry);

    switch (type) {
        case 'education':
            return {
                title: list(get('degree'), get('field')),
                subtitle: list(get('institution'), get('location')),
                date,
                notes: [
                    labelled('Grade', get('grade')),
                    labelled('Relevant coursework', get('coursework')),
                ],
                prose: get('description'),
            };
        case 'experience':
            return {
                title: get('role'),
                subtitle: list(
                    get('organisation'),
                    get('location'),
                    employmentTypes[get('employment_type')] ?? '',
                ),
                date,
                bullets: [get('responsibilities'), get('achievements')],
            };
        case 'research':
            return {
                title: get('title'),
                subtitle: get('organisation'),
                date,
                notes: [labelled('Supervisor', get('supervisor'))],
                prose: get('description'),
                bullets: [get('outcomes')],
            };
        case 'projects':
            return {
                title: get('title'),
                subtitle: get('role'),
                date,
                prose: get('description'),
                notes: [labelled('Technologies', get('technologies'))],
                link: get('url'),
            };
        case 'publications':
            return {
                title: get('title'),
                subtitle: get('authors'),
                date,
                notes: [
                    list(get('venue'), publicationStatus[get('status')] ?? ''),
                ],
                link: get('url'),
            };
        case 'awards':
            return {
                title: get('title'),
                subtitle: get('issuer'),
                date,
                prose: get('description'),
            };
        case 'leadership':
            return {
                title: get('role'),
                subtitle: get('organisation'),
                date,
                bullets: [get('responsibilities')],
            };
        case 'conferences':
            return {
                title: get('title'),
                subtitle: list(
                    get('participation'),
                    get('organiser'),
                    get('location'),
                ),
                date,
                prose: get('description'),
            };
        case 'certifications':
            return {
                title: get('name'),
                subtitle: get('issuer'),
                date,
                notes: [labelled('Expires', formatMonth(entry.expires))],
                link: get('url'),
            };
        case 'references':
            return {
                title: get('name'),
                subtitle: list(get('position'), get('institution')),
                notes: [list(get('email'), get('phone'))],
            };
        default:
            return { title: get('title') };
    }
}

/**
 * Print an entry as separate blocks.
 *
 * They are siblings of the section heading, not wrapped together, because the
 * PDF library only moves a title to the next page along with its text when
 * the two are next to each other.
 */
function entryBlocks(
    entry: BuilderEntry,
    type: string,
    theme: Theme,
    narrow: boolean,
    first: boolean,
): ReactNode[] {
    const item = printed(type, entry);
    const notes = (item.notes ?? []).filter(Boolean);
    const bullets = (item.bullets ?? []).filter(Boolean).join('\n');
    const prose = item.prose ?? '';
    const href = webAddress(item.link);
    const hasBody = Boolean(prose || bullets || notes.length || href);

    if (!item.title && !item.subtitle && !item.date && !hasBody) {
        return [];
    }

    return [
        <View
            key={entry.id}
            wrap={false}
            minPresenceAhead={hasBody ? theme.fontSize * 4.6 : 0}
            style={{
                marginTop: first ? 0 : theme.fontSize * 0.75,
                flexDirection: narrow ? 'column' : 'row',
            }}
        >
            <View style={narrow ? {} : { flex: 1, paddingRight: 12 }}>
                {item.title !== '' && (
                    <Text style={{ fontWeight: 700 }}>{item.title}</Text>
                )}
                {item.subtitle !== undefined && item.subtitle !== '' && (
                    <Text style={{ fontStyle: 'italic' }}>{item.subtitle}</Text>
                )}
            </View>
            {item.date !== undefined && item.date !== '' && (
                <Text style={{ color: theme.accentColor }}>{item.date}</Text>
            )}
        </View>,
        ...notes.map((note, index) => (
            <Text key={`${entry.id}-note-${index}`}>{note}</Text>
        )),
        ...proseBlocks(prose, 3).map((block, index) => (
            <View key={`${entry.id}-prose-${index}`}>{block}</View>
        )),
        ...bulletBlocks(bullets, theme).map((block, index) => (
            <View key={`${entry.id}-bullet-${index}`}>{block}</View>
        )),
        ...(href
            ? [
                  <Text key={`${entry.id}-link`}>
                      <PageLink href={href} color={theme.accentColor}>
                          {shortAddress(item.link)}
                      </PageLink>
                  </Text>,
              ]
            : []),
    ];
}

/** Skills on one line per category, in the order the categories appear. */
function skillBlocks(entries: BuilderEntry[]): ReactNode[] {
    const groups = new Map<string, string[]>();

    for (const entry of entries) {
        const name = textOf(entry.name);

        if (name !== '') {
            const category = textOf(entry.category);
            groups.set(category, [...(groups.get(category) ?? []), name]);
        }
    }

    return [...groups].map(([category, names]) => (
        <Text key={category} style={{ marginTop: 1.5 }}>
            {category !== '' && (
                <Text style={{ fontWeight: 700 }}>{category}: </Text>
            )}
            {names.join(', ')}
        </Text>
    ));
}

function languageBlocks(entries: BuilderEntry[]): ReactNode[] {
    return entries
        .filter((entry) => textOf(entry.name) !== '')
        .map((entry) => {
            const level = languageLevels[textOf(entry.proficiency)];

            return (
                <Text key={entry.id} style={{ marginTop: 1.5 }}>
                    <Text style={{ fontWeight: 700 }}>
                        {textOf(entry.name)}
                    </Text>
                    {level && ` (${level})`}
                </Text>
            );
        });
}

/** Print a whole section, or nothing at all when it is empty or hidden. */
export function sectionBlocks(
    section: BuilderSection,
    theme: Theme,
    { narrow = false, first = false } = {},
): ReactNode[] {
    if (!section.isVisible) {
        return [];
    }

    let body: ReactNode[];

    switch (section.type) {
        case 'summary':
        case 'custom':
            body = proseBlocks(section.content, theme.fontSize * 0.5);
            break;
        case 'skills':
            body = skillBlocks(section.entries);
            break;
        case 'languages':
            body = languageBlocks(section.entries);
            break;
        default: {
            body = [];

            for (const entry of section.entries) {
                body.push(
                    ...entryBlocks(
                        entry,
                        section.type,
                        theme,
                        narrow,
                        body.length === 0,
                    ),
                );
            }
        }
    }

    return body.length === 0
        ? []
        : [
              <SectionHeading
                  key={`${section.key}-heading`}
                  theme={theme}
                  first={first}
              >
                  {section.title}
              </SectionHeading>,
              ...body.map((block, index) => (
                  <Flat key={`${section.key}-${index}`}>{block}</Flat>
              )),
          ];
}

/** Gives a block a key of its own without adding a box around it. */
function Flat({ children }: { children: ReactNode }) {
    return <>{children}</>;
}
