<?php

namespace App\Support;

use App\Enums\BuilderTemplateType;
use App\Enums\CvSopDocumentStatus;
use App\Models\CvSopDocument;
use App\Models\CvSopSection;

/**
 * Works out how finished a document is from what is saved in it.
 *
 * @phpstan-type Check array{done: bool, label: string, section: string, field: string|null, entry: string|null}
 */
final class BuilderProgress
{
    /**
     * The name the details of the document go by in the section list.
     */
    public const DETAILS = 'details';

    /**
     * Summarise the progress of a document.
     *
     * @return array{strength: int, strengthLabel: string, completedSections: int, totalSections: int, sections: array<string, bool>, nextAction: array{label: string, section: string|null, field: string|null, entry: string|null}}
     */
    public static function for(CvSopDocument $document): array
    {
        $checks = self::checks($document);
        $sections = [];

        foreach ($checks as $check) {
            $sections[$check['section']] = ($sections[$check['section']] ?? true) && $check['done'];
        }

        $done = count(array_filter($checks, fn (array $check): bool => $check['done']));
        $strength = (int) floor($done / max(count($checks), 1) * 100);
        $next = collect($checks)->first(fn (array $check): bool => ! $check['done']);

        return [
            'strength' => $strength,
            'strengthLabel' => match (true) {
                $strength >= 85 => 'Strong foundation',
                $strength >= 60 => 'Good direction',
                $strength > 0 => 'Getting started',
                default => 'Fresh start',
            },
            'completedSections' => count(array_filter($sections)),
            'totalSections' => count($sections),
            'sections' => $sections,
            'nextAction' => [
                'label' => $next['label'] ?? 'Attach it to an application',
                'section' => $next['section'] ?? null,
                'field' => $next['field'] ?? null,
                'entry' => $next['entry'] ?? null,
            ],
        ];
    }

    /**
     * Derive the stored status from the progress.
     */
    public static function status(CvSopDocument $document): CvSopDocumentStatus
    {
        return match (self::for($document)['strength']) {
            0 => CvSopDocumentStatus::Draft,
            100 => CvSopDocumentStatus::Complete,
            default => CvSopDocumentStatus::InProgress,
        };
    }

    /**
     * Count the words of a statement the way word processors do.
     */
    public static function words(CvSopDocument $document): int
    {
        return $document->sections
            ->filter(fn (CvSopSection $section): bool => $section->is_visible)
            ->sum(fn (CvSopSection $section): int => (int) preg_match_all('/\S+/u', (string) $section->content));
    }

    /**
     * List everything a finished document of this kind has.
     *
     * @return list<Check>
     */
    private static function checks(CvSopDocument $document): array
    {
        $checks = [];

        foreach ($document->type->detailFields() as $field) {
            if ($field['required'] ?? false) {
                $checks[] = [
                    'done' => trim((string) ($document->details[$field['name']] ?? '')) !== '',
                    'label' => 'Add your '.mb_strtolower($field['label']),
                    'section' => self::DETAILS,
                    'field' => $field['name'],
                    'entry' => null,
                ];
            }
        }

        foreach ($document->sections as $section) {
            // A hidden section is not printed, so it does not have to be finished.
            if (! $section->is_visible) {
                continue;
            }

            $gap = $section->firstGap();
            $entryName = $section->type->entryName();
            $checks[] = [
                'done' => $section->isFilled(),
                'label' => match (true) {
                    $gap !== null => sprintf('Fill in “%s” under %s', $gap['label'], $section->title),
                    $entryName !== null => sprintf('Add your first %s', $entryName),
                    default => sprintf('Write your “%s” section', $section->title),
                },
                'section' => $section->key,
                'field' => $gap['field'] ?? null,
                'entry' => $gap['entry'] ?? null,
            ];
        }

        $limit = (int) ($document->details['word_limit'] ?? 0);

        if ($document->type === BuilderTemplateType::Sop && $limit > 0) {
            $excess = self::words($document) - $limit;
            $checks[] = [
                'done' => $excess <= 0,
                'label' => sprintf('Cut %d %s to meet the limit', $excess, $excess === 1 ? 'word' : 'words'),
                'section' => self::DETAILS,
                'field' => 'word_limit',
                'entry' => null,
            ];
        }

        return $checks;
    }
}
