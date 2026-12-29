import { Document, Image, Page, Text, View } from '@react-pdf/renderer';
import type { ReactNode } from 'react';

import { shortAddress, textOf, webAddress } from '@/lib/builder/fields';
import type { PrintableDocument } from '@/types/builder';
import { PageLink, PageNumber, tint } from './blocks';
import type { Theme } from './blocks';
import { sectionBlocks } from './cv-sections';

type Props = { source: PrintableDocument; theme: Theme; photo: string | null };

/** Short sections that read well in a narrow column. */
const sideSections = ['skills', 'languages', 'certifications', 'references'];

const SIDE_WIDTH = 176;

type Contact = { key: string; text: string; href: string | null };

/** The contact details the student filled in, ready to print. */
function contactsOf(source: PrintableDocument): Contact[] {
    const { details } = source;
    const email = textOf(details.email);
    const phone = textOf(details.phone);
    const contacts: Contact[] = [
        {
            key: 'email',
            text: email,
            href: /^\S+@\S+\.\S+$/.test(email) ? `mailto:${email}` : null,
        },
        {
            key: 'phone',
            text: phone,
            href: phone && `tel:${phone.replace(/[^\d+]/g, '')}`,
        },
        { key: 'location', text: textOf(details.location), href: null },
        {
            key: 'nationality',
            text:
                textOf(details.nationality) &&
                `Nationality: ${textOf(details.nationality)}`,
            href: null,
        },
        ...['linkedin_url', 'portfolio_url', 'github_url', 'website_url'].map(
            (key) => ({
                key,
                text: shortAddress(details[key]),
                href: webAddress(details[key]),
            }),
        ),
    ];

    return contacts.filter((contact) => contact.text !== '');
}

function ContactText({ contact, color }: { contact: Contact; color: string }) {
    return contact.href ? (
        <PageLink href={contact.href} color={color}>
            {contact.text}
        </PageLink>
    ) : (
        <Text style={{ color }}>{contact.text}</Text>
    );
}

/** Contact details on wrapping lines. */
function ContactRow({
    contacts,
    color,
    centered = false,
}: {
    contacts: Contact[];
    color: string;
    centered?: boolean;
}) {
    return (
        <View
            style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                justifyContent: centered ? 'center' : 'flex-start',
                columnGap: 14,
                rowGap: 1,
                marginTop: 5,
            }}
        >
            {contacts.map((contact) => (
                <ContactText
                    key={contact.key}
                    contact={contact}
                    color={color}
                />
            ))}
        </View>
    );
}

function Photo({ src, size }: { src: string; size: number }) {
    return (
        <Image
            src={src}
            style={{ width: size, height: size, objectFit: 'cover' }}
        />
    );
}

function Header({ source, theme, photo }: Props) {
    const { layout } = source.design;
    const contacts = contactsOf(source);
    const title = textOf(source.details.professional_title);
    const name = source.ownerName;

    if (layout === 'classic') {
        return (
            <View style={{ alignItems: 'center', marginBottom: 14 }}>
                {photo && (
                    <View style={{ marginBottom: 8 }}>
                        <Photo src={photo} size={68} />
                    </View>
                )}
                <Text
                    style={{
                        fontSize: theme.fontSize * 2.4,
                        lineHeight: 1.15,
                        textAlign: 'center',
                    }}
                >
                    {name}
                </Text>
                {title !== '' && (
                    <Text
                        style={{
                            fontSize: theme.fontSize * 1.15,
                            fontStyle: 'italic',
                            color: theme.accentColor,
                            textAlign: 'center',
                        }}
                    >
                        {title}
                    </Text>
                )}
                <ContactRow
                    contacts={contacts}
                    color={theme.textColor}
                    centered
                />
            </View>
        );
    }

    if (layout === 'academic') {
        return (
            <View
                style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'flex-end',
                    paddingBottom: 9,
                    marginBottom: 13,
                    borderBottomWidth: 2,
                    borderBottomColor: theme.accentColor,
                }}
            >
                <View style={{ flex: 1, paddingRight: 18 }}>
                    <Text
                        style={{
                            fontSize: theme.fontSize * 2,
                            fontWeight: 700,
                            lineHeight: 1.2,
                        }}
                    >
                        {name}
                    </Text>
                    {title !== '' && (
                        <Text style={{ fontSize: theme.fontSize * 1.1 }}>
                            {title}
                        </Text>
                    )}
                </View>
                <View style={{ maxWidth: 215, alignItems: 'flex-end' }}>
                    {contacts.map((contact) => (
                        <ContactText
                            key={contact.key}
                            contact={contact}
                            color={theme.textColor}
                        />
                    ))}
                </View>
                {photo && (
                    <View style={{ marginLeft: 14 }}>
                        <Photo src={photo} size={72} />
                    </View>
                )}
            </View>
        );
    }

    if (layout === 'scholarship') {
        return (
            <View
                style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: theme.accentColor,
                    // Reaches the edges of the paper, past the page margins.
                    marginTop: -theme.margin.y,
                    marginHorizontal: -theme.margin.x,
                    marginBottom: 18,
                    paddingVertical: 24,
                    paddingHorizontal: theme.margin.x,
                }}
            >
                <View style={{ flex: 1 }}>
                    <Text
                        style={{
                            fontSize: theme.fontSize * 2.3,
                            fontWeight: 700,
                            lineHeight: 1.2,
                            color: '#ffffff',
                        }}
                    >
                        {name}
                    </Text>
                    {title !== '' && (
                        <Text
                            style={{
                                fontSize: theme.fontSize * 1.15,
                                color: '#ffffff',
                            }}
                        >
                            {title}
                        </Text>
                    )}
                    <ContactRow contacts={contacts} color="#ffffff" />
                </View>
                {photo && (
                    <View style={{ marginLeft: 18 }}>
                        <Photo src={photo} size={78} />
                    </View>
                )}
            </View>
        );
    }

    // Modern. With two columns the contact details are in the side column.
    return (
        <View
            style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: 15,
            }}
        >
            {photo && theme.columns === 1 && (
                <View style={{ marginRight: 16 }}>
                    <Photo src={photo} size={72} />
                </View>
            )}
            <View style={{ flex: 1 }}>
                <Text
                    style={{
                        fontSize: theme.fontSize * 2.8,
                        fontWeight: 700,
                        lineHeight: 1.1,
                    }}
                >
                    {name}
                </Text>
                {title !== '' && (
                    <Text
                        style={{
                            marginTop: 3,
                            fontSize: theme.fontSize * 1.25,
                            color: theme.accentColor,
                        }}
                    >
                        {title}
                    </Text>
                )}
                {theme.columns === 1 && (
                    <ContactRow contacts={contacts} color={theme.textColor} />
                )}
            </View>
        </View>
    );
}

export default function CvDocument({ source, theme, photo }: Props) {
    const isSide = (type: string): boolean =>
        theme.columns === 2 && sideSections.includes(type);
    const print = (side: boolean): ReactNode[] => {
        const blocks: ReactNode[] = [];

        for (const section of source.sections) {
            if (isSide(section.type) === side) {
                blocks.push(
                    ...sectionBlocks(section, theme, {
                        narrow: side,
                        first: blocks.length === 0,
                    }),
                );
            }
        }

        return blocks;
    };
    const page = {
        fontFamily: theme.families,
        fontSize: theme.fontSize,
        lineHeight: theme.lineSpacing,
        color: theme.textColor,
        paddingTop: theme.margin.y,
        paddingBottom: theme.margin.y,
    };
    const header = <Header source={source} theme={theme} photo={photo} />;
    const footer = <PageNumber theme={theme} name={source.ownerName} />;
    const isModern = source.design.layout === 'modern';

    return (
        <Document
            title={source.title}
            author={source.ownerName}
            creator=""
            producer=""
        >
            {theme.columns === 1 ? (
                <Page
                    size="A4"
                    style={{ ...page, paddingHorizontal: theme.margin.x }}
                >
                    {header}
                    {print(false)}
                    {footer}
                </Page>
            ) : isModern ? (
                <Page size="A4" style={page}>
                    <View
                        fixed
                        style={{
                            position: 'absolute',
                            top: 0,
                            bottom: 0,
                            left: 0,
                            width: SIDE_WIDTH,
                            backgroundColor: tint(theme.accentColor, 0.09),
                        }}
                    />
                    <View style={{ flexDirection: 'row' }}>
                        <View
                            style={{ width: SIDE_WIDTH, paddingHorizontal: 18 }}
                        >
                            {photo && (
                                <View style={{ marginBottom: 14 }}>
                                    <Photo src={photo} size={92} />
                                </View>
                            )}
                            {contactsOf(source).map((contact) => (
                                <View
                                    key={contact.key}
                                    wrap={false}
                                    style={{ marginBottom: 3 }}
                                >
                                    <ContactText
                                        contact={contact}
                                        color={theme.textColor}
                                    />
                                </View>
                            ))}
                            <View style={{ height: 14 }} />
                            {print(true)}
                        </View>
                        <View
                            style={{
                                flex: 1,
                                paddingLeft: 24,
                                paddingRight: theme.margin.x * 0.8,
                            }}
                        >
                            {header}
                            {print(false)}
                        </View>
                    </View>
                    {footer}
                </Page>
            ) : (
                <Page
                    size="A4"
                    style={{ ...page, paddingHorizontal: theme.margin.x }}
                >
                    {header}
                    <View style={{ flexDirection: 'row' }}>
                        <View style={{ flex: 1, paddingRight: 22 }}>
                            {print(false)}
                        </View>
                        <View style={{ width: SIDE_WIDTH - 26 }}>
                            {print(true)}
                        </View>
                    </View>
                    {footer}
                </Page>
            )}
        </Document>
    );
}
