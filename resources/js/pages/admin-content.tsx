import { Head, router } from '@inertiajs/react';
import {
    Eye,
    EyeOff,
    FileText,
    LayoutTemplate,
    Pencil,
    Plus,
    Quote,
    Sparkles,
    Trash2,
    X,
} from 'lucide-react';
import { useState } from 'react';

import { confirmAction } from '@/components/confirm-dialog';
import InputError from '@/components/input-error';
import type {
    AdminContentBlockRecord,
    AdminContentImpactStat,
    AdminContentProps,
    AdminContentTemplate,
    AdminTemplateLayout,
    AdminContentTestimonial,
    ScholarshipOption,
} from '@/types/domain';
import PageHeader from '@/components/page-header';

type TabKey =
    | 'testimonials'
    | 'impact-stats'
    | 'content-blocks'
    | 'builder-templates';

export default function AdminContent({
    testimonials,
    impactStats,
    contentBlocks,
    builderTemplates,
    options,
    stats,
}: AdminContentProps) {
    const [active, setActive] = useState<TabKey>('testimonials');

    const tabs: Array<{
        key: TabKey;
        label: string;
        count: number;
        icon: typeof Quote;
    }> = [
        {
            key: 'testimonials',
            label: 'Testimonials',
            count: stats.testimonials,
            icon: Quote,
        },
        {
            key: 'impact-stats',
            label: 'Impact stats',
            count: stats.impactStats,
            icon: Sparkles,
        },
        {
            key: 'content-blocks',
            label: 'Content blocks',
            count: stats.contentBlocks,
            icon: FileText,
        },
        {
            key: 'builder-templates',
            label: 'Builder templates',
            count: stats.templates,
            icon: LayoutTemplate,
        },
    ];

    return (
        <>
            <Head title="Content" />
            <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6 lg:p-8">
                <div className="mx-auto max-w-7xl space-y-6">
                    <PageHeader
                        title="Content"
                        description="Curate the stories, numbers, and building blocks that appear across Scholarly."
                    />

                    <div className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-xl bg-scholarly-sky/60 p-1">
                        {tabs.map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setActive(tab.key)}
                                className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold whitespace-nowrap ${active === tab.key ? 'bg-scholarly-surface text-scholarly-navy shadow-sm' : 'text-scholarly-slate hover:text-scholarly-navy'}`}
                            >
                                <tab.icon className="size-3.5" />
                                {tab.label} ({tab.count})
                            </button>
                        ))}
                    </div>

                    {active === 'testimonials' && (
                        <TestimonialsManager
                            records={testimonials}
                            tones={options.tones}
                        />
                    )}
                    {active === 'impact-stats' && (
                        <ImpactStatsManager
                            records={impactStats}
                            icons={options.icons}
                        />
                    )}
                    {active === 'content-blocks' && (
                        <ContentBlocksManager
                            records={contentBlocks}
                            tones={options.tones}
                            blockTypes={options.blockTypes}
                            icons={options.icons}
                        />
                    )}
                    {active === 'builder-templates' && (
                        <TemplatesManager
                            records={builderTemplates}
                            templateTypes={options.templateTypes}
                            layouts={options.layouts}
                            tones={options.tones}
                        />
                    )}
                </div>
            </div>
        </>
    );
}

function visibilityUrl(kind: TabKey, id: number): string {
    return `/admin-content/${kind}/${id}/toggle`;
}

function ToggleRow({
    visible,
    onToggle,
    label,
}: {
    visible: boolean;
    onToggle: () => void;
    label: string;
}) {
    return (
        <button
            type="button"
            onClick={onToggle}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${visible ? 'bg-scholarly-teal-soft text-scholarly-teal-dark' : 'bg-scholarly-blue-white text-scholarly-slate'}`}
            aria-label={`Toggle visibility for ${label}`}
        >
            {visible ? (
                <Eye className="size-3" />
            ) : (
                <EyeOff className="size-3" />
            )}
            {visible ? 'Visible' : 'Hidden'}
        </button>
    );
}

function TestimonialsManager({
    records,
    tones,
}: {
    records: AdminContentTestimonial[];
    tones: ScholarshipOption[];
}) {
    const [editing, setEditing] = useState<AdminContentTestimonial | null>(
        null,
    );
    const [values, setValues] = useState({
        quote: '',
        author_name: '',
        author_detail: '',
        initials: '',
        tone: 'gold',
        is_published: true,
        sort_order: '0',
    });

    const reset = () => {
        setEditing(null);
        setValues({
            quote: '',
            author_name: '',
            author_detail: '',
            initials: '',
            tone: 'gold',
            is_published: true,
            sort_order: '0',
        });
    };

    const startEdit = (record: AdminContentTestimonial) => {
        setEditing(record);
        setValues({
            quote: record.quote,
            author_name: record.authorName,
            author_detail: record.authorDetail ?? '',
            initials: record.initials,
            tone: record.tone,
            is_published: record.isPublished,
            sort_order: String(record.sortOrder),
        });
    };

    const submit = () => {
        const payload = {
            quote: values.quote,
            author_name: values.author_name,
            author_detail: values.author_detail || null,
            initials: values.initials || null,
            tone: values.tone,
            is_published: values.is_published,
            sort_order: Number(values.sort_order) || 0,
        };

        if (editing !== null) {
            router.patch(`/admin-content/testimonials/${editing.id}`, payload, {
                preserveScroll: true,
                onSuccess: reset,
            });
        } else {
            router.post('/admin-content/testimonials', payload, {
                preserveScroll: true,
                onSuccess: reset,
            });
        }
    };

    const remove = async (record: AdminContentTestimonial) => {
        if (!(await confirmAction({ title: 'Delete this testimonial?' }))) {
            return;
        }

        router.delete(`/admin-content/testimonials/${record.id}`, {
            preserveScroll: true,
        });
    };

    return (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-5 sm:p-6">
                <div className="divide-y divide-scholarly-border-soft">
                    {records.map((record) => (
                        <div
                            key={record.id}
                            className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start"
                        >
                            <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold">
                                    “{record.quote}”
                                </p>
                                <p className="mt-2 text-xs font-bold text-scholarly-slate">
                                    {record.authorName}
                                    {record.authorDetail
                                        ? ` · ${record.authorDetail}`
                                        : ''}
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <ToggleRow
                                    visible={record.isPublished}
                                    label={record.authorName}
                                    onToggle={() =>
                                        router.post(
                                            visibilityUrl(
                                                'testimonials',
                                                record.id,
                                            ),
                                            {},
                                            { preserveScroll: true },
                                        )
                                    }
                                />
                                <button
                                    type="button"
                                    onClick={() => startEdit(record)}
                                    className="inline-flex size-8 items-center justify-center rounded-lg border border-scholarly-border text-scholarly-slate hover:border-scholarly-blue hover:text-scholarly-blue"
                                    aria-label="Edit testimonial"
                                >
                                    <Pencil className="size-3.5" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => remove(record)}
                                    className="inline-flex size-8 items-center justify-center rounded-lg border border-scholarly-border text-scholarly-slate hover:border-scholarly-coral hover:text-scholarly-coral-dark"
                                    aria-label="Delete testimonial"
                                >
                                    <Trash2 className="size-3.5" />
                                </button>
                            </div>
                        </div>
                    ))}
                    {records.length === 0 && (
                        <p className="py-10 text-center text-sm text-scholarly-slate">
                            No testimonials yet.
                        </p>
                    )}
                </div>
            </section>

            <section className="h-fit rounded-2xl border border-scholarly-border bg-scholarly-surface p-6">
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold">
                        {editing === null
                            ? 'Add testimonial'
                            : 'Edit testimonial'}
                    </h2>
                    {editing !== null && (
                        <button
                            type="button"
                            onClick={reset}
                            className="inline-flex size-8 items-center justify-center rounded-lg border border-scholarly-border text-scholarly-slate"
                            aria-label="Cancel edit"
                        >
                            <X className="size-4" />
                        </button>
                    )}
                </div>
                <div className="mt-4 space-y-4">
                    <TextAreaField
                        label="Quote"
                        value={values.quote}
                        onChange={(value) =>
                            setValues((current) => ({
                                ...current,
                                quote: value,
                            }))
                        }
                    />
                    <TextField
                        label="Author name"
                        value={values.author_name}
                        onChange={(value) =>
                            setValues((current) => ({
                                ...current,
                                author_name: value,
                            }))
                        }
                    />
                    <TextField
                        label="Author detail"
                        value={values.author_detail}
                        onChange={(value) =>
                            setValues((current) => ({
                                ...current,
                                author_detail: value,
                            }))
                        }
                    />
                    <div className="grid grid-cols-2 gap-3">
                        <TextField
                            label="Initials"
                            value={values.initials}
                            maxLength={4}
                            onChange={(value) =>
                                setValues((current) => ({
                                    ...current,
                                    initials: value.toUpperCase(),
                                }))
                            }
                        />
                        <SelectField
                            label="Tone"
                            value={values.tone}
                            options={tones}
                            onChange={(value) =>
                                setValues((current) => ({
                                    ...current,
                                    tone: value,
                                }))
                            }
                        />
                    </div>
                    <TextField
                        label="Sort order"
                        type="number"
                        value={values.sort_order}
                        onChange={(value) =>
                            setValues((current) => ({
                                ...current,
                                sort_order: value,
                            }))
                        }
                    />
                    <CheckboxField
                        label="Published"
                        checked={values.is_published}
                        onChange={(checked) =>
                            setValues((current) => ({
                                ...current,
                                is_published: checked,
                            }))
                        }
                    />
                    <SaveButton
                        editing={editing !== null}
                        disabled={
                            values.quote.trim() === '' ||
                            values.author_name.trim() === ''
                        }
                        label="testimonial"
                        onClick={submit}
                    />
                </div>
            </section>
        </div>
    );
}

function ImpactStatsManager({
    records,
    icons,
}: {
    records: AdminContentImpactStat[];
    icons: ScholarshipOption[];
}) {
    const [editing, setEditing] = useState<AdminContentImpactStat | null>(null);
    const [values, setValues] = useState({
        key: '',
        label: '',
        value: '0',
        icon: 'book',
        is_published: true,
        sort_order: '0',
    });

    const reset = () => {
        setEditing(null);
        setValues({
            key: '',
            label: '',
            value: '0',
            icon: 'book',
            is_published: true,
            sort_order: '0',
        });
    };

    const startEdit = (record: AdminContentImpactStat) => {
        setEditing(record);
        setValues({
            key: record.key,
            label: record.label,
            value: String(record.value),
            icon: record.icon,
            is_published: record.isPublished,
            sort_order: String(record.sortOrder),
        });
    };

    const submit = () => {
        const payload = {
            key: values.key,
            label: values.label,
            value: Number(values.value) || 0,
            icon: values.icon,
            is_published: values.is_published,
            sort_order: Number(values.sort_order) || 0,
        };

        if (editing !== null) {
            router.patch(`/admin-content/impact-stats/${editing.id}`, payload, {
                preserveScroll: true,
                onSuccess: reset,
            });
        } else {
            router.post('/admin-content/impact-stats', payload, {
                preserveScroll: true,
                onSuccess: reset,
            });
        }
    };

    const remove = async (record: AdminContentImpactStat) => {
        if (!(await confirmAction({ title: 'Delete this impact stat?' }))) {
            return;
        }

        router.delete(`/admin-content/impact-stats/${record.id}`, {
            preserveScroll: true,
        });
    };

    return (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-5 sm:p-6">
                <div className="divide-y divide-scholarly-border-soft">
                    {records.map((record) => (
                        <div
                            key={record.id}
                            className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                        >
                            <div className="min-w-0 flex-1">
                                <p className="text-sm font-bold">
                                    {record.label}{' '}
                                    <span className="text-scholarly-blue">
                                        = {record.value.toLocaleString()}
                                    </span>
                                </p>
                                <p className="mt-0.5 text-xs text-scholarly-slate">
                                    key: {record.key} · icon: {record.icon}
                                </p>
                            </div>
                            <ToggleRow
                                visible={record.isPublished}
                                label={record.label}
                                onToggle={() =>
                                    router.post(
                                        visibilityUrl(
                                            'impact-stats',
                                            record.id,
                                        ),
                                        {},
                                        { preserveScroll: true },
                                    )
                                }
                            />
                            <button
                                type="button"
                                onClick={() => startEdit(record)}
                                className="inline-flex size-8 items-center justify-center rounded-lg border border-scholarly-border text-scholarly-slate hover:border-scholarly-blue hover:text-scholarly-blue"
                                aria-label="Edit impact stat"
                            >
                                <Pencil className="size-3.5" />
                            </button>
                            <button
                                type="button"
                                onClick={() => remove(record)}
                                className="inline-flex size-8 items-center justify-center rounded-lg border border-scholarly-border text-scholarly-slate hover:border-scholarly-coral hover:text-scholarly-coral-dark"
                                aria-label="Delete impact stat"
                            >
                                <Trash2 className="size-3.5" />
                            </button>
                        </div>
                    ))}
                    {records.length === 0 && (
                        <p className="py-10 text-center text-sm text-scholarly-slate">
                            No impact stats yet.
                        </p>
                    )}
                </div>
            </section>

            <section className="h-fit rounded-2xl border border-scholarly-border bg-scholarly-surface p-6">
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold">
                        {editing === null
                            ? 'Add impact stat'
                            : 'Edit impact stat'}
                    </h2>
                    {editing !== null && (
                        <button
                            type="button"
                            onClick={reset}
                            className="inline-flex size-8 items-center justify-center rounded-lg border border-scholarly-border text-scholarly-slate"
                            aria-label="Cancel edit"
                        >
                            <X className="size-4" />
                        </button>
                    )}
                </div>
                <div className="mt-4 space-y-4">
                    <TextField
                        label="Key"
                        value={values.key}
                        onChange={(value) =>
                            setValues((current) => ({
                                ...current,
                                key: value,
                            }))
                        }
                    />
                    <TextField
                        label="Label"
                        value={values.label}
                        onChange={(value) =>
                            setValues((current) => ({
                                ...current,
                                label: value,
                            }))
                        }
                    />
                    <div className="grid grid-cols-2 gap-3">
                        <TextField
                            label="Value"
                            type="number"
                            value={values.value}
                            onChange={(value) =>
                                setValues((current) => ({
                                    ...current,
                                    value,
                                }))
                            }
                        />
                        <SelectField
                            label="Icon"
                            value={values.icon}
                            options={icons}
                            onChange={(value) =>
                                setValues((current) => ({
                                    ...current,
                                    icon: value,
                                }))
                            }
                        />
                    </div>
                    <TextField
                        label="Sort order"
                        type="number"
                        value={values.sort_order}
                        onChange={(value) =>
                            setValues((current) => ({
                                ...current,
                                sort_order: value,
                            }))
                        }
                    />
                    <CheckboxField
                        label="Published"
                        checked={values.is_published}
                        onChange={(checked) =>
                            setValues((current) => ({
                                ...current,
                                is_published: checked,
                            }))
                        }
                    />
                    <SaveButton
                        editing={editing !== null}
                        disabled={
                            values.key.trim() === '' ||
                            values.label.trim() === ''
                        }
                        label="impact stat"
                        onClick={submit}
                    />
                </div>
            </section>
        </div>
    );
}

function ContentBlocksManager({
    records,
    tones,
    blockTypes,
    icons,
}: {
    records: AdminContentBlockRecord[];
    tones: ScholarshipOption[];
    blockTypes: ScholarshipOption[];
    icons: ScholarshipOption[];
}) {
    const [editing, setEditing] = useState<AdminContentBlockRecord | null>(
        null,
    );
    const [values, setValues] = useState({
        type: 'feature',
        eyebrow: '',
        title: '',
        body: '',
        badge: '',
        icon: 'book',
        tone: 'blue',
        is_published: true,
        sort_order: '0',
    });

    const reset = () => {
        setEditing(null);
        setValues({
            type: 'feature',
            eyebrow: '',
            title: '',
            body: '',
            badge: '',
            icon: 'book',
            tone: 'blue',
            is_published: true,
            sort_order: '0',
        });
    };

    const startEdit = (record: AdminContentBlockRecord) => {
        setEditing(record);
        setValues({
            type: record.type,
            eyebrow: record.eyebrow ?? '',
            title: record.title,
            body: record.body ?? '',
            badge: record.badge ?? '',
            icon: record.icon ?? 'book',
            tone: record.tone,
            is_published: record.isPublished,
            sort_order: String(record.sortOrder),
        });
    };

    const submit = () => {
        const payload = {
            type: values.type,
            eyebrow: values.eyebrow || null,
            title: values.title,
            body: values.body || null,
            badge: values.badge || null,
            icon: values.icon || null,
            tone: values.tone,
            is_published: values.is_published,
            sort_order: Number(values.sort_order) || 0,
        };

        if (editing !== null) {
            router.patch(
                `/admin-content/content-blocks/${editing.id}`,
                payload,
                {
                    preserveScroll: true,
                    onSuccess: reset,
                },
            );
        } else {
            router.post('/admin-content/content-blocks', payload, {
                preserveScroll: true,
                onSuccess: reset,
            });
        }
    };

    const remove = async (record: AdminContentBlockRecord) => {
        if (!(await confirmAction({ title: 'Delete this content block?' }))) {
            return;
        }

        router.delete(`/admin-content/content-blocks/${record.id}`, {
            preserveScroll: true,
        });
    };

    return (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-5 sm:p-6">
                <div className="divide-y divide-scholarly-border-soft">
                    {records.map((record) => (
                        <div
                            key={record.id}
                            className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start"
                        >
                            <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold text-scholarly-blue">
                                    {record.type}
                                </p>
                                <p className="mt-1 text-sm font-bold">
                                    {record.title}
                                </p>
                                {record.body !== null && (
                                    <p className="mt-1 text-xs text-scholarly-slate">
                                        {record.body}
                                    </p>
                                )}
                            </div>
                            <div className="flex items-center gap-2">
                                <ToggleRow
                                    visible={record.isPublished}
                                    label={record.title}
                                    onToggle={() =>
                                        router.post(
                                            visibilityUrl(
                                                'content-blocks',
                                                record.id,
                                            ),
                                            {},
                                            { preserveScroll: true },
                                        )
                                    }
                                />
                                <button
                                    type="button"
                                    onClick={() => startEdit(record)}
                                    className="inline-flex size-8 items-center justify-center rounded-lg border border-scholarly-border text-scholarly-slate hover:border-scholarly-blue hover:text-scholarly-blue"
                                    aria-label="Edit content block"
                                >
                                    <Pencil className="size-3.5" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => remove(record)}
                                    className="inline-flex size-8 items-center justify-center rounded-lg border border-scholarly-border text-scholarly-slate hover:border-scholarly-coral hover:text-scholarly-coral-dark"
                                    aria-label="Delete content block"
                                >
                                    <Trash2 className="size-3.5" />
                                </button>
                            </div>
                        </div>
                    ))}
                    {records.length === 0 && (
                        <p className="py-10 text-center text-sm text-scholarly-slate">
                            No content blocks yet.
                        </p>
                    )}
                </div>
            </section>

            <section className="h-fit rounded-2xl border border-scholarly-border bg-scholarly-surface p-6">
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold">
                        {editing === null
                            ? 'Add content block'
                            : 'Edit content block'}
                    </h2>
                    {editing !== null && (
                        <button
                            type="button"
                            onClick={reset}
                            className="inline-flex size-8 items-center justify-center rounded-lg border border-scholarly-border text-scholarly-slate"
                            aria-label="Cancel edit"
                        >
                            <X className="size-4" />
                        </button>
                    )}
                </div>
                <div className="mt-4 space-y-4">
                    <SelectField
                        label="Type"
                        value={values.type}
                        options={blockTypes}
                        onChange={(value) =>
                            setValues((current) => ({
                                ...current,
                                type: value,
                            }))
                        }
                    />
                    <TextField
                        label="Title"
                        value={values.title}
                        onChange={(value) =>
                            setValues((current) => ({
                                ...current,
                                title: value,
                            }))
                        }
                    />
                    <TextField
                        label="Eyebrow"
                        value={values.eyebrow}
                        onChange={(value) =>
                            setValues((current) => ({
                                ...current,
                                eyebrow: value,
                            }))
                        }
                    />
                    <TextAreaField
                        label="Body"
                        value={values.body}
                        onChange={(value) =>
                            setValues((current) => ({
                                ...current,
                                body: value,
                            }))
                        }
                    />
                    <div className="grid grid-cols-2 gap-3">
                        <TextField
                            label="Badge"
                            value={values.badge}
                            onChange={(value) =>
                                setValues((current) => ({
                                    ...current,
                                    badge: value,
                                }))
                            }
                        />
                        <SelectField
                            label="Icon"
                            value={values.icon}
                            options={icons}
                            onChange={(value) =>
                                setValues((current) => ({
                                    ...current,
                                    icon: value,
                                }))
                            }
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <SelectField
                            label="Tone"
                            value={values.tone}
                            options={tones}
                            onChange={(value) =>
                                setValues((current) => ({
                                    ...current,
                                    tone: value,
                                }))
                            }
                        />
                        <TextField
                            label="Sort order"
                            type="number"
                            value={values.sort_order}
                            onChange={(value) =>
                                setValues((current) => ({
                                    ...current,
                                    sort_order: value,
                                }))
                            }
                        />
                    </div>
                    <CheckboxField
                        label="Published"
                        checked={values.is_published}
                        onChange={(checked) =>
                            setValues((current) => ({
                                ...current,
                                is_published: checked,
                            }))
                        }
                    />
                    <SaveButton
                        editing={editing !== null}
                        disabled={values.title.trim() === ''}
                        label="content block"
                        onClick={submit}
                    />
                </div>
            </section>
        </div>
    );
}

function TemplatesManager({
    records,
    templateTypes,
    layouts,
    tones,
}: {
    records: AdminContentTemplate[];
    templateTypes: ScholarshipOption[];
    layouts: AdminTemplateLayout[];
    tones: ScholarshipOption[];
}) {
    const [editing, setEditing] = useState<AdminContentTemplate | null>(null);
    const [values, setValues] = useState({
        type: 'cv',
        name: '',
        slug: '',
        description: '',
        accent: 'blue',
        layout: 'classic',
        sections: '[]',
        is_recommended: false,
        is_active: true,
        sort_order: '0',
    });
    const [sectionsError, setSectionsError] = useState('');

    const reset = () => {
        setEditing(null);
        setValues({
            type: 'cv',
            name: '',
            slug: '',
            description: '',
            accent: 'blue',
            layout: 'classic',
            sections: '[]',
            is_recommended: false,
            is_active: true,
            sort_order: '0',
        });
    };

    const startEdit = (record: AdminContentTemplate) => {
        setEditing(record);
        setValues({
            type: record.type,
            name: record.name,
            slug: record.slug,
            description: record.description,
            accent: record.accent,
            layout: record.layout,
            sections: JSON.stringify(record.sections ?? [], null, 2),
            is_recommended: record.isRecommended,
            is_active: record.isActive,
            sort_order: String(record.sortOrder),
        });
    };

    const submit = () => {
        setSectionsError('');

        let sections: Array<{ key: string; title: string }> = [];

        try {
            const parsed = JSON.parse(values.sections || '[]');
            if (Array.isArray(parsed)) {
                sections = parsed;
            }
        } catch {
            setSectionsError('Sections must be valid JSON.');
            return;
        }

        const payload = {
            type: values.type,
            name: values.name,
            slug: values.slug || null,
            description: values.description,
            accent: values.accent,
            layout: values.layout,
            sections,
            is_recommended: values.is_recommended,
            is_active: values.is_active,
            sort_order: Number(values.sort_order) || 0,
        };

        if (editing !== null) {
            router.patch(
                `/admin-content/builder-templates/${editing.id}`,
                payload,
                { preserveScroll: true, onSuccess: reset },
            );
        } else {
            router.post('/admin-content/builder-templates', payload, {
                preserveScroll: true,
                onSuccess: reset,
            });
        }
    };

    const remove = async (record: AdminContentTemplate) => {
        if (
            !(await confirmAction({
                title: `Delete template "${record.name}"?`,
            }))
        ) {
            return;
        }

        router.delete(`/admin-content/builder-templates/${record.id}`, {
            preserveScroll: true,
        });
    };

    return (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
            <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-5 sm:p-6">
                <div className="divide-y divide-scholarly-border-soft">
                    {records.map((record) => (
                        <div
                            key={record.id}
                            className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start"
                        >
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="w-fit shrink-0 rounded-full bg-scholarly-blue-soft px-2 py-0.5 text-xs font-bold whitespace-nowrap text-scholarly-blue">
                                        {record.typeLabel}
                                    </span>
                                    {record.isRecommended && (
                                        <span className="w-fit shrink-0 rounded-full bg-scholarly-gold-soft px-2 py-0.5 text-xs font-bold whitespace-nowrap text-scholarly-gold-dark">
                                            Recommended
                                        </span>
                                    )}
                                </div>
                                <p className="mt-1 text-sm font-bold">
                                    {record.name}
                                </p>
                                <p className="mt-1 text-xs text-scholarly-slate">
                                    {record.description}
                                </p>
                                <p className="mt-1 text-xs text-scholarly-slate-light">
                                    {record.usage} documents ·{' '}
                                    {record.sections.length} sections
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <ToggleRow
                                    visible={record.isActive}
                                    label={record.name}
                                    onToggle={() =>
                                        router.post(
                                            visibilityUrl(
                                                'builder-templates',
                                                record.id,
                                            ),
                                            {},
                                            { preserveScroll: true },
                                        )
                                    }
                                />
                                <button
                                    type="button"
                                    onClick={() => startEdit(record)}
                                    className="inline-flex size-8 items-center justify-center rounded-lg border border-scholarly-border text-scholarly-slate hover:border-scholarly-blue hover:text-scholarly-blue"
                                    aria-label="Edit template"
                                >
                                    <Pencil className="size-3.5" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => remove(record)}
                                    className="inline-flex size-8 items-center justify-center rounded-lg border border-scholarly-border text-scholarly-slate hover:border-scholarly-coral hover:text-scholarly-coral-dark"
                                    aria-label="Delete template"
                                >
                                    <Trash2 className="size-3.5" />
                                </button>
                            </div>
                        </div>
                    ))}
                    {records.length === 0 && (
                        <p className="py-10 text-center text-sm text-scholarly-slate">
                            No builder templates yet.
                        </p>
                    )}
                </div>
            </section>

            <section className="h-fit rounded-2xl border border-scholarly-border bg-scholarly-surface p-6">
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold">
                        {editing === null ? 'Add template' : 'Edit template'}
                    </h2>
                    {editing !== null && (
                        <button
                            type="button"
                            onClick={reset}
                            className="inline-flex size-8 items-center justify-center rounded-lg border border-scholarly-border text-scholarly-slate"
                            aria-label="Cancel edit"
                        >
                            <X className="size-4" />
                        </button>
                    )}
                </div>
                <div className="mt-4 space-y-4">
                    <SelectField
                        label="Builder type"
                        value={values.type}
                        options={templateTypes}
                        onChange={(value) =>
                            setValues((current) => ({
                                ...current,
                                type: value,
                                layout:
                                    layouts.find(
                                        (layout) => layout.type === value,
                                    )?.value ?? current.layout,
                            }))
                        }
                    />
                    <SelectField
                        label="Page design"
                        value={values.layout}
                        options={layouts.filter(
                            (layout) => layout.type === values.type,
                        )}
                        onChange={(value) =>
                            setValues((current) => ({
                                ...current,
                                layout: value,
                            }))
                        }
                    />
                    <TextField
                        label="Name"
                        value={values.name}
                        onChange={(value) =>
                            setValues((current) => ({
                                ...current,
                                name: value,
                            }))
                        }
                    />
                    <TextField
                        label="Slug (optional)"
                        value={values.slug}
                        onChange={(value) =>
                            setValues((current) => ({
                                ...current,
                                slug: value,
                            }))
                        }
                    />
                    <TextAreaField
                        label="Description"
                        value={values.description}
                        onChange={(value) =>
                            setValues((current) => ({
                                ...current,
                                description: value,
                            }))
                        }
                    />
                    <div className="grid grid-cols-2 gap-3">
                        <SelectField
                            label="Accent"
                            value={values.accent}
                            options={tones}
                            onChange={(value) =>
                                setValues((current) => ({
                                    ...current,
                                    accent: value,
                                }))
                            }
                        />
                        <TextField
                            label="Sort order"
                            type="number"
                            value={values.sort_order}
                            onChange={(value) =>
                                setValues((current) => ({
                                    ...current,
                                    sort_order: value,
                                }))
                            }
                        />
                    </div>
                    <TextAreaField
                        label="Sections (JSON)"
                        value={values.sections}
                        rows={5}
                        onChange={(value) =>
                            setValues((current) => ({
                                ...current,
                                sections: value,
                            }))
                        }
                    />
                    <InputError message={sectionsError} />
                    <CheckboxField
                        label="Recommended"
                        checked={values.is_recommended}
                        onChange={(checked) =>
                            setValues((current) => ({
                                ...current,
                                is_recommended: checked,
                            }))
                        }
                    />
                    <CheckboxField
                        label="Active"
                        checked={values.is_active}
                        onChange={(checked) =>
                            setValues((current) => ({
                                ...current,
                                is_active: checked,
                            }))
                        }
                    />
                    <SaveButton
                        editing={editing !== null}
                        disabled={
                            values.name.trim() === '' ||
                            values.description.trim() === ''
                        }
                        label="template"
                        onClick={submit}
                    />
                </div>
            </section>
        </div>
    );
}

function TextField({
    label,
    value,
    onChange,
    type = 'text',
    maxLength,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    type?: string;
    maxLength?: number;
}) {
    return (
        <label className="block">
            <span className="mb-1.5 block text-xs font-bold">{label}</span>
            <input
                type={type}
                value={value}
                maxLength={maxLength}
                onChange={(event) => onChange(event.target.value)}
                className="h-10 w-full rounded-lg border border-scholarly-border bg-scholarly-blue-white px-3 text-xs outline-none focus:border-scholarly-blue"
            />
        </label>
    );
}

function TextAreaField({
    label,
    value,
    onChange,
    rows = 3,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    rows?: number;
}) {
    return (
        <label className="block">
            <span className="mb-1.5 block text-xs font-bold">{label}</span>
            <textarea
                value={value}
                rows={rows}
                onChange={(event) => onChange(event.target.value)}
                className="w-full rounded-lg border border-scholarly-border bg-scholarly-blue-white px-3 py-2 text-xs outline-none focus:border-scholarly-blue"
            />
        </label>
    );
}

function SelectField({
    label,
    value,
    options,
    onChange,
}: {
    label: string;
    value: string;
    options: ScholarshipOption[];
    onChange: (value: string) => void;
}) {
    return (
        <label className="block">
            <span className="mb-1.5 block text-xs font-bold">{label}</span>
            <select
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className="h-10 w-full rounded-lg border border-scholarly-border bg-scholarly-blue-white px-3 text-xs font-semibold outline-none focus:border-scholarly-blue"
            >
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
        </label>
    );
}

function CheckboxField({
    label,
    checked,
    onChange,
}: {
    label: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
}) {
    return (
        <label className="flex items-center gap-2 text-xs font-semibold">
            <input
                type="checkbox"
                checked={checked}
                onChange={(event) => onChange(event.target.checked)}
            />
            {label}
        </label>
    );
}

function SaveButton({
    editing,
    disabled,
    label,
    onClick,
}: {
    editing: boolean;
    disabled: boolean;
    label: string;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-scholarly-blue text-xs font-bold text-white hover:bg-scholarly-blue-dark disabled:opacity-40"
        >
            {editing ? (
                'Save changes'
            ) : (
                <>
                    <Plus className="size-4" /> Add {label}
                </>
            )}
        </button>
    );
}

AdminContent.layout = () => ({
    breadcrumbs: [{ title: 'Content', href: '/admin-content' }],
});
