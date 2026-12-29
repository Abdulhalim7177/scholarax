import type {
    BuilderDocument,
    BuilderDraft,
    BuilderTemplate,
    PrintableDocument,
} from '@/types/builder';

/** Combine a draft with its template into something that can be printed. */
export function printableOf(
    document: Omit<BuilderDocument, 'progress'>,
    draft: BuilderDraft,
    templates: BuilderTemplate[],
    photoUrl: string | null,
): PrintableDocument {
    return {
        type: document.type,
        title: draft.title,
        ownerName: document.ownerName,
        photoUrl,
        design:
            templates.find((template) => template.id === draft.templateId)
                ?.design ?? document.design,
        settings: draft.settings,
        details: draft.details,
        sections: draft.sections,
    };
}
