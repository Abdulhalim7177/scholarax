<?php

namespace App\Enums;

enum BuilderTemplateType: string
{
    case Cv = 'cv';
    case Sop = 'sop';

    /**
     * Get the human-readable label for the builder type.
     */
    public function label(): string
    {
        return match ($this) {
            self::Cv => 'CV',
            self::Sop => 'Statement of purpose',
        };
    }

    /**
     * Get the short label used for mode switches.
     */
    public function shortLabel(): string
    {
        return match ($this) {
            self::Cv => 'CV',
            self::Sop => 'SOP',
        };
    }

    /**
     * Get the default document title for new documents.
     */
    public function defaultTitle(): string
    {
        return match ($this) {
            self::Cv => 'My CV',
            self::Sop => 'My statement of purpose',
        };
    }

    /**
     * Get the matching kind of application document.
     */
    public function applicationDocumentType(): ApplicationDocumentType
    {
        return match ($this) {
            self::Cv => ApplicationDocumentType::Cv,
            self::Sop => ApplicationDocumentType::Sop,
        };
    }

    /**
     * Get the fields that describe the document as a whole.
     *
     * @return list<array{name: string, label: string, kind: string, required?: bool, help?: string, options?: array<string, string>}>
     */
    public function detailFields(): array
    {
        return match ($this) {
            self::Cv => [
                ['name' => 'professional_title', 'label' => 'Professional title', 'kind' => 'text', 'required' => true, 'help' => 'For example “Public policy graduate”.'],
                ['name' => 'email', 'label' => 'Email address', 'kind' => 'email', 'required' => true],
                ['name' => 'phone', 'label' => 'Phone number', 'kind' => 'text', 'required' => true],
                ['name' => 'location', 'label' => 'Location', 'kind' => 'text', 'required' => true, 'help' => 'City and country are enough.'],
                ['name' => 'nationality', 'label' => 'Nationality (optional)', 'kind' => 'text'],
                ['name' => 'linkedin_url', 'label' => 'LinkedIn link', 'kind' => 'url'],
                ['name' => 'portfolio_url', 'label' => 'Portfolio link', 'kind' => 'url'],
                ['name' => 'github_url', 'label' => 'GitHub link', 'kind' => 'url'],
                ['name' => 'website_url', 'label' => 'Personal website', 'kind' => 'url'],
            ],
            self::Sop => [
                ['name' => 'heading', 'label' => 'Heading on the page (optional)', 'kind' => 'text', 'help' => 'Leave empty to print “Statement of purpose”.'],
                ['name' => 'university', 'label' => 'Target university', 'kind' => 'text', 'required' => true],
                ['name' => 'programme', 'label' => 'Target programme', 'kind' => 'text', 'required' => true],
                ['name' => 'degree_level', 'label' => 'Degree level', 'kind' => 'select', 'options' => [
                    'undergraduate' => 'Undergraduate',
                    'masters' => 'Master’s',
                    'phd' => 'PhD',
                    'postdoctoral' => 'Postdoctoral',
                    'other' => 'Other',
                ]],
                ['name' => 'word_limit', 'label' => 'Word limit', 'kind' => 'number', 'help' => 'Copy this from the university or scholarship instructions.'],
                ['name' => 'research_interests', 'label' => 'Research interests', 'kind' => 'prose', 'help' => 'Notes for you. They are not printed.'],
                ['name' => 'application_notes', 'label' => 'Application notes', 'kind' => 'prose', 'help' => 'Questions the statement must answer, for example. They are not printed.'],
            ],
        };
    }
}
