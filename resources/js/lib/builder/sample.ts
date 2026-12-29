import type {
    BuilderEntry,
    BuilderMode,
    BuilderSection,
    DocumentDesign,
    PrintableDocument,
} from '@/types/builder';

const section = (
    type: string,
    title: string,
    values: Partial<BuilderSection>,
): BuilderSection => ({
    key: type,
    type,
    title,
    content: '',
    entries: [],
    isVisible: true,
    ...values,
});

const entries = (...items: Array<Omit<BuilderEntry, 'id'>>): BuilderEntry[] =>
    items.map((item, index) => ({ id: String(index), ...item }));

const cvSections: BuilderSection[] = [
    section('summary', 'Professional Summary', {
        content:
            'Public health graduate with three years of community research. I turn survey evidence into programmes that rural clinics can run themselves.',
    }),
    section('education', 'Education', {
        entries: entries(
            {
                degree: 'BSc Public Health',
                institution: 'University of Example',
                start: '2018-09',
                end: '2022-07',
                grade: 'First class',
            },
            {
                degree: 'Secondary certificate',
                institution: 'Example College',
                end: '2018',
            },
        ),
    }),
    section('research', 'Research Experience', {
        entries: entries({
            title: 'Clinic access in rural districts',
            organisation: 'Example Research Centre',
            start: '2022-10',
            current: true,
            outcomes: 'Interviewed 240 households\nPresented to two ministries',
        }),
    }),
    section('experience', 'Work Experience', {
        entries: entries({
            role: 'Programme officer',
            organisation: 'Example Health Trust',
            start: '2023-01',
            current: true,
            responsibilities:
                'Led a team of six health workers\nCut missed appointments by a third',
        }),
    }),
    section('awards', 'Scholarships & Awards', {
        entries: entries({
            title: 'Dean’s prize for best dissertation',
            issuer: 'University of Example',
            date: '2022',
        }),
    }),
    section('leadership', 'Leadership & Volunteering', {
        entries: entries({
            role: 'President',
            organisation: 'Student Health Society',
            start: '2020',
            end: '2021',
        }),
    }),
    section('skills', 'Technical Skills', {
        entries: entries(
            { name: 'Survey design', category: 'Research' },
            { name: 'R', category: 'Research' },
            { name: 'Budgeting', category: 'Delivery' },
        ),
    }),
    section('languages', 'Languages', {
        entries: entries(
            { name: 'English', proficiency: 'c2' },
            { name: 'French', proficiency: 'b2' },
        ),
    }),
];

const statementSections: BuilderSection[] = [
    [
        'Introduction',
        'The clinic in my town opened twice a week. On the other five days, my mother was the clinic. She kept a notebook of every fever and every birth, and I learned to read from it.',
    ],
    [
        'Academic Journey',
        'I studied public health to understand what that notebook meant. In my final year I followed 240 households across three districts and found that distance mattered less than trust: families walked past a new clinic to reach a nurse they knew.',
    ],
    [
        'Why This Programme and University',
        'The programme’s work on community-led care asks the question I keep returning to. I want to learn how to design trials that respect the people inside them, and to test whether trusted local workers can carry the load my mother carried alone.',
    ],
    [
        'Future Goals and Expected Impact',
        'After the degree I will return to build a district network where every notebook like hers is part of the health record.',
    ],
].map(([title, content], index) => ({
    ...section('narrative', title, { content }),
    key: `sample-${index}`,
}));

/** Example content, used to show a template before anything is written. */
export function sampleDocument(
    type: BuilderMode,
    design: DocumentDesign,
    sectionKeys: string[],
): PrintableDocument {
    const position = ({ key }: BuilderSection): number => {
        const index = sectionKeys.indexOf(key);

        return index === -1 ? sectionKeys.length : index;
    };

    return {
        type,
        title: 'Example',
        ownerName: 'Your Name',
        photoUrl: null,
        design,
        settings: {},
        details:
            type === 'cv'
                ? {
                      professional_title: 'Public health graduate',
                      email: 'you@example.com',
                      phone: '+234 800 000 0000',
                      location: 'Your city, your country',
                  }
                : {
                      heading: 'The notebook my mother kept',
                      university: 'University of Example',
                      programme: 'MSc Public Health',
                  },
        sections:
            type === 'cv'
                ? cvSections.toSorted((a, b) => position(a) - position(b))
                : statementSections,
    };
}
