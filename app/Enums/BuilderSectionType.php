<?php

namespace App\Enums;

/**
 * The kinds of section a CV or statement is made of.
 *
 * The fields listed here drive both the editor and the validation.
 *
 * @phpstan-type Field array{name: string, label: string, kind: string, required?: bool, help?: string, options?: array<string, string>}
 */
enum BuilderSectionType: string
{
    case Summary = 'summary';
    case Experience = 'experience';
    case Education = 'education';
    case Research = 'research';
    case Projects = 'projects';
    case Publications = 'publications';
    case Awards = 'awards';
    case Leadership = 'leadership';
    case Conferences = 'conferences';
    case Certifications = 'certifications';
    case Skills = 'skills';
    case Languages = 'languages';
    case References = 'references';
    case Narrative = 'narrative';
    case Custom = 'custom';

    /**
     * Get the section kinds a type of document may contain.
     *
     * @return list<self>
     */
    public static function for(BuilderTemplateType $type): array
    {
        return $type === BuilderTemplateType::Sop
            ? [self::Narrative]
            : array_values(array_filter(self::cases(), fn (self $case): bool => $case !== self::Narrative));
    }

    /**
     * Get the heading a new section starts with.
     */
    public function title(): string
    {
        return match ($this) {
            self::Summary => 'Professional summary',
            self::Experience => 'Work experience',
            self::Education => 'Education',
            self::Research => 'Research experience',
            self::Projects => 'Projects',
            self::Publications => 'Publications and manuscripts',
            self::Awards => 'Scholarships and awards',
            self::Leadership => 'Leadership and volunteering',
            self::Conferences => 'Conferences and workshops',
            self::Certifications => 'Certifications and memberships',
            self::Skills => 'Technical skills',
            self::Languages => 'Languages',
            self::References => 'References',
            self::Narrative => 'New section',
            self::Custom => 'Other information',
        };
    }

    /**
     * Get the name of a single entry, or null when the section is plain text.
     */
    public function entryName(): ?string
    {
        return match ($this) {
            self::Experience => 'job',
            self::Education => 'qualification',
            self::Research => 'research project',
            self::Projects => 'project',
            self::Publications => 'publication',
            self::Awards => 'award',
            self::Leadership => 'role',
            self::Conferences => 'event',
            self::Certifications => 'certificate',
            self::Skills => 'skill',
            self::Languages => 'language',
            self::References => 'referee',
            self::Summary, self::Narrative, self::Custom => null,
        };
    }

    /**
     * Get the fields of one entry.
     *
     * @return list<Field>
     */
    public function fields(): array
    {
        $dates = fn (string $current): array => [
            ['name' => 'start', 'label' => 'Start date', 'kind' => 'month'],
            ['name' => 'end', 'label' => 'End date', 'kind' => 'month'],
            ['name' => 'current', 'label' => $current, 'kind' => 'flag'],
        ];

        return match ($this) {
            self::Education => [
                ['name' => 'degree', 'label' => 'Degree or certificate', 'kind' => 'text', 'required' => true],
                ['name' => 'field', 'label' => 'Field of study', 'kind' => 'text'],
                ['name' => 'institution', 'label' => 'Institution', 'kind' => 'text', 'required' => true],
                ['name' => 'location', 'label' => 'Location', 'kind' => 'text'],
                ...$dates('I am currently studying here'),
                ['name' => 'grade', 'label' => 'Grade or CGPA', 'kind' => 'text'],
                ['name' => 'coursework', 'label' => 'Relevant coursework (optional)', 'kind' => 'text'],
                ['name' => 'description', 'label' => 'Description', 'kind' => 'prose', 'help' => 'For example your thesis title or a class ranking.'],
            ],
            self::Experience => [
                ['name' => 'role', 'label' => 'Job title', 'kind' => 'text', 'required' => true],
                ['name' => 'organisation', 'label' => 'Organisation', 'kind' => 'text', 'required' => true],
                ['name' => 'employment_type', 'label' => 'Employment type', 'kind' => 'select', 'options' => [
                    'full-time' => 'Full-time',
                    'part-time' => 'Part-time',
                    'contract' => 'Contract',
                    'internship' => 'Internship',
                    'freelance' => 'Freelance',
                    'national-service' => 'National service',
                ]],
                ['name' => 'location', 'label' => 'Location', 'kind' => 'text'],
                ...$dates('I currently work here'),
                ['name' => 'responsibilities', 'label' => 'Responsibilities', 'kind' => 'bullets', 'help' => 'One per line. Each line becomes a bullet point.'],
                ['name' => 'achievements', 'label' => 'Achievements', 'kind' => 'bullets', 'help' => 'One per line. Use numbers where you can.'],
            ],
            self::Research => [
                ['name' => 'title', 'label' => 'Research title', 'kind' => 'text', 'required' => true],
                ['name' => 'organisation', 'label' => 'Institution or organisation', 'kind' => 'text', 'required' => true],
                ['name' => 'supervisor', 'label' => 'Supervisor (optional)', 'kind' => 'text'],
                ...$dates('This research is ongoing'),
                ['name' => 'description', 'label' => 'Research description', 'kind' => 'prose'],
                ['name' => 'outcomes', 'label' => 'Methods and outcomes', 'kind' => 'bullets', 'help' => 'One per line. Each line becomes a bullet point.'],
            ],
            self::Projects => [
                ['name' => 'title', 'label' => 'Project title', 'kind' => 'text', 'required' => true],
                ['name' => 'role', 'label' => 'Your role', 'kind' => 'text'],
                ['name' => 'date', 'label' => 'Date', 'kind' => 'month'],
                ['name' => 'url', 'label' => 'Project link (optional)', 'kind' => 'url'],
                ['name' => 'technologies', 'label' => 'Technologies used', 'kind' => 'text'],
                ['name' => 'description', 'label' => 'Project description', 'kind' => 'prose'],
            ],
            self::Publications => [
                ['name' => 'title', 'label' => 'Publication title', 'kind' => 'text', 'required' => true],
                ['name' => 'authors', 'label' => 'Authors', 'kind' => 'text', 'required' => true, 'help' => 'In the order they appear on the paper.'],
                ['name' => 'venue', 'label' => 'Journal or conference', 'kind' => 'text'],
                ['name' => 'date', 'label' => 'Publication date', 'kind' => 'month'],
                ['name' => 'url', 'label' => 'DOI or link', 'kind' => 'url'],
                ['name' => 'status', 'label' => 'Status', 'kind' => 'select', 'options' => [
                    'published' => 'Published',
                    'accepted' => 'Accepted',
                    'under-review' => 'Under review',
                    'in-preparation' => 'In preparation',
                ]],
            ],
            self::Awards => [
                ['name' => 'title', 'label' => 'Award name', 'kind' => 'text', 'required' => true],
                ['name' => 'issuer', 'label' => 'Awarded by', 'kind' => 'text', 'required' => true],
                ['name' => 'date', 'label' => 'Date', 'kind' => 'month'],
                ['name' => 'description', 'label' => 'Description', 'kind' => 'prose', 'help' => 'For example how many people applied, or what it paid for.'],
            ],
            self::Leadership => [
                ['name' => 'role', 'label' => 'Position', 'kind' => 'text', 'required' => true],
                ['name' => 'organisation', 'label' => 'Organisation', 'kind' => 'text', 'required' => true],
                ...$dates('I currently hold this position'),
                ['name' => 'responsibilities', 'label' => 'Responsibilities and achievements', 'kind' => 'bullets', 'help' => 'One per line. Each line becomes a bullet point.'],
            ],
            self::Conferences => [
                ['name' => 'title', 'label' => 'Conference or workshop', 'kind' => 'text', 'required' => true],
                ['name' => 'participation', 'label' => 'How you took part', 'kind' => 'text', 'help' => 'For example speaker, poster presenter or participant.'],
                ['name' => 'organiser', 'label' => 'Organiser', 'kind' => 'text'],
                ['name' => 'location', 'label' => 'Location', 'kind' => 'text'],
                ['name' => 'date', 'label' => 'Date', 'kind' => 'month'],
                ['name' => 'description', 'label' => 'Description', 'kind' => 'prose'],
            ],
            self::Certifications => [
                ['name' => 'name', 'label' => 'Certificate or membership', 'kind' => 'text', 'required' => true],
                ['name' => 'issuer', 'label' => 'Issued by', 'kind' => 'text', 'required' => true],
                ['name' => 'date', 'label' => 'Issue date', 'kind' => 'month'],
                ['name' => 'expires', 'label' => 'Expiry date (optional)', 'kind' => 'month'],
                ['name' => 'url', 'label' => 'Credential link', 'kind' => 'url'],
            ],
            self::Skills => [
                ['name' => 'name', 'label' => 'Skill', 'kind' => 'text', 'required' => true],
                ['name' => 'category', 'label' => 'Category (optional)', 'kind' => 'text', 'help' => 'Skills with the same category are listed together.'],
            ],
            self::Languages => [
                ['name' => 'name', 'label' => 'Language', 'kind' => 'text', 'required' => true],
                ['name' => 'proficiency', 'label' => 'Level', 'kind' => 'select', 'required' => true, 'options' => [
                    'native' => 'Native',
                    'c2' => 'C2, proficient',
                    'c1' => 'C1, advanced',
                    'b2' => 'B2, upper intermediate',
                    'b1' => 'B1, intermediate',
                    'a2' => 'A2, elementary',
                    'a1' => 'A1, beginner',
                ]],
            ],
            self::References => [
                ['name' => 'name', 'label' => 'Name', 'kind' => 'text', 'required' => true],
                ['name' => 'position', 'label' => 'Position', 'kind' => 'text'],
                ['name' => 'institution', 'label' => 'Institution', 'kind' => 'text', 'required' => true],
                ['name' => 'email', 'label' => 'Email', 'kind' => 'email'],
                ['name' => 'phone', 'label' => 'Phone (optional)', 'kind' => 'text'],
            ],
            self::Summary, self::Narrative, self::Custom => [],
        };
    }

    /**
     * Get short writing advice for the section.
     *
     * @return list<string>
     */
    public function tips(): array
    {
        return match ($this) {
            self::Summary => ['Keep it to three or four sentences.', 'Say what you do, what you have achieved and what you want next.'],
            self::Experience => ['Start each line with a verb, such as “Led” or “Designed”.', 'Put your most recent job first.'],
            self::Education => ['Put your most recent qualification first.', 'Give your grade on the scale your institution uses.'],
            self::Research => ['Say what question you asked and what you found.'],
            self::Projects => ['Explain the problem, what you built and who used it.'],
            self::Publications => ['Be honest about status. “Under review” is worth listing.'],
            self::Awards => ['Mention how competitive the award was if you know.'],
            self::Leadership => ['Give numbers: people led, money raised, events run.'],
            self::Conferences => ['List events where you spoke or presented first.'],
            self::Certifications => ['Leave out certificates that have expired.'],
            self::Skills => ['List skills you could talk about in an interview.'],
            self::Languages => ['Levels follow the European CEFR scale, which most universities know.'],
            self::References => ['Ask your referees before you list them.'],
            self::Narrative => ['Write one idea per paragraph.', 'Read it aloud. If you run out of breath, split the sentence.'],
            self::Custom => ['Use this for anything that does not fit another section.'],
        };
    }
}
