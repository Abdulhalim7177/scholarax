<?php

namespace App\Enums;

/**
 * The page designs a document can be printed in.
 *
 * Each case has a matching renderer in resources/js/layouts/builder/pdf.
 */
enum BuilderLayout: string
{
    case Classic = 'classic';
    case Modern = 'modern';
    case Academic = 'academic';
    case Scholarship = 'scholarship';
    case Story = 'story';
    case Research = 'research';
    case Career = 'career';

    public const FONTS = [
        'eb-garamond' => 'EB Garamond',
        'noto-serif' => 'Noto Serif',
        'inter' => 'Inter',
        'noto-sans' => 'Noto Sans',
    ];

    public const HEADING_STYLES = [
        'ruled' => 'Line below',
        'bar' => 'Accent bar',
        'shaded' => 'Shaded band',
        'plain' => 'Plain',
    ];

    public const MARGINS = [
        'compact' => 'Compact',
        'normal' => 'Normal',
        'wide' => 'Wide',
    ];

    public const MIN_FONT_SIZE = 9;

    public const MAX_FONT_SIZE = 12.5;

    /**
     * Get the human-readable name of the design.
     */
    public function label(): string
    {
        return match ($this) {
            self::Classic => 'Classic',
            self::Modern => 'Modern',
            self::Academic => 'Academic',
            self::Scholarship => 'Scholarship',
            self::Story => 'Story-led',
            self::Research => 'Research forward',
            self::Career => 'Career and impact',
        };
    }

    /**
     * Get the kind of document the design is for.
     */
    public function type(): BuilderTemplateType
    {
        return match ($this) {
            self::Story, self::Research, self::Career => BuilderTemplateType::Sop,
            default => BuilderTemplateType::Cv,
        };
    }

    /**
     * Get the design used when a document has no template.
     */
    public static function defaultFor(BuilderTemplateType $type): self
    {
        return $type === BuilderTemplateType::Cv ? self::Classic : self::Story;
    }

    /**
     * Determine whether the design has a side column.
     */
    public function supportsColumns(): bool
    {
        return in_array($this, [self::Modern, self::Scholarship], true);
    }

    /**
     * Determine whether a statement in this design can show section headings.
     */
    public function supportsHeadings(): bool
    {
        return $this === self::Research;
    }

    /**
     * Get the styling a document starts with, apart from the accent colour.
     *
     * @return array{font: string, fontSize: float, textColor: string, headingStyle: string, columns: int, margins: string, lineSpacing: float, showHeadings: bool}
     */
    public function defaults(): array
    {
        return [
            'font' => match ($this) {
                self::Classic, self::Story => 'eb-garamond',
                self::Academic, self::Research => 'noto-serif',
                self::Modern => 'inter',
                self::Scholarship, self::Career => 'noto-sans',
            },
            'fontSize' => match ($this) {
                self::Classic => 11.0,
                self::Story => 12.0,
                self::Research, self::Career => 10.5,
                self::Modern => 9.5,
                self::Academic, self::Scholarship => 9.5,
            },
            'textColor' => '#1f2933',
            'headingStyle' => match ($this) {
                self::Modern => 'plain',
                self::Scholarship => 'bar',
                default => 'ruled',
            },
            'columns' => $this === self::Modern ? 2 : 1,
            'margins' => 'normal',
            'lineSpacing' => match ($this) {
                self::Story => 1.5,
                self::Research, self::Career => 1.4,
                default => 1.35,
            },
            'showHeadings' => $this->supportsHeadings(),
        ];
    }
}
