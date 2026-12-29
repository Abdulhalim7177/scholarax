export type BuilderMode = 'cv' | 'sop';

export type BuilderOption = { value: string; label: string };

export type BuilderField = {
    name: string;
    label: string;
    kind:
        | 'text'
        | 'email'
        | 'url'
        | 'number'
        | 'month'
        | 'flag'
        | 'select'
        | 'prose'
        | 'bullets';
    required: boolean;
    help: string | null;
    options: BuilderOption[];
};

export type FieldValue = string | number | boolean | null | undefined;

export type BuilderEntry = { id: string; [field: string]: FieldValue };

export type BuilderSection = {
    key: string;
    type: string;
    title: string;
    content: string;
    entries: BuilderEntry[];
    isVisible: boolean;
};

export type SectionType = {
    value: string;
    title: string;
    /** What one entry is called, or null when the section is plain text. */
    entryName: string | null;
    fields: BuilderField[];
    tips: string[];
};

export type FontName = 'eb-garamond' | 'noto-serif' | 'inter' | 'noto-sans';

export type DocumentStyle = {
    font: FontName;
    fontSize: number;
    textColor: string;
    accentColor: string;
    headingStyle: 'ruled' | 'bar' | 'shaded' | 'plain';
    columns: number;
    margins: 'compact' | 'normal' | 'wide';
    lineSpacing: number;
    showHeadings: boolean;
};

export type DocumentDesign = {
    layout:
        | 'classic'
        | 'modern'
        | 'academic'
        | 'scholarship'
        | 'story'
        | 'research'
        | 'career';
    supportsColumns: boolean;
    supportsHeadings: boolean;
    defaults: DocumentStyle;
};

export type BuilderTemplate = {
    id: number;
    name: string;
    description: string;
    recommended: boolean;
    sectionKeys: string[];
    design: DocumentDesign;
};

export type BuilderProgress = {
    strength: number;
    strengthLabel: string;
    completedSections: number;
    totalSections: number;
    sections: Record<string, boolean>;
    nextAction: {
        label: string;
        section: string | null;
        field: string | null;
        entry: string | null;
    };
};

export type BuilderAttachment = {
    id: number;
    applicationId: number;
    applicationTitle: string;
    statusLabel: string;
};

export type BuilderDocumentSummary = {
    id: number;
    type: BuilderMode;
    title: string;
    isDefault: boolean;
    status: 'draft' | 'in_progress' | 'complete';
    statusLabel: string;
    templateName: string;
    revision: number;
    lastSavedAt: string | null;
    progress: BuilderProgress;
    attachments: BuilderAttachment[];
};

export type BuilderDocument = BuilderDocumentSummary & {
    ownerName: string;
    templateId: number | null;
    design: DocumentDesign;
    details: Record<string, FieldValue>;
    settings: Partial<DocumentStyle>;
    photoUrl: string | null;
    sections: BuilderSection[];
};

export type BuilderApplication = {
    id: number;
    title: string;
    deadline: string | null;
    documents: Array<{
        id: number;
        type: string;
        title: string;
        builderDocumentId: number;
        statusLabel: string;
    }>;
};

export type StyleOptions = {
    fonts: BuilderOption[];
    headingStyles: BuilderOption[];
    margins: BuilderOption[];
    minFontSize: number;
    maxFontSize: number;
};

export type BuilderCatalogue = {
    detailFields: BuilderField[];
    sectionTypes: SectionType[];
    styleOptions: StyleOptions;
};

export type BuilderLibraryProps = BuilderCatalogue & {
    mode: BuilderMode;
    documents: BuilderDocumentSummary[];
    templates: BuilderTemplate[];
    applications: BuilderApplication[];
};

export type BuilderEditorProps = BuilderCatalogue & {
    document: BuilderDocument;
    templates: BuilderTemplate[];
    applications: BuilderApplication[];
    otherDocumentId: number | null;
};

export type BuilderPreviewProps = {
    /** Progress is private to the owner. */
    document: Omit<BuilderDocument, 'progress'>;
    canEdit: boolean;
};

/** The parts of a document a student edits, held in the browser. */
export type BuilderDraft = {
    title: string;
    templateId: number | null;
    details: Record<string, FieldValue>;
    settings: Partial<DocumentStyle>;
    sections: BuilderSection[];
};

/** Everything needed to print a document. */
export type PrintableDocument = {
    type: BuilderMode;
    title: string;
    ownerName: string;
    photoUrl: string | null;
    design: DocumentDesign;
    settings: Partial<DocumentStyle>;
    details: Record<string, FieldValue>;
    sections: BuilderSection[];
};
