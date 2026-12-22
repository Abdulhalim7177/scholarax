import { Head, router } from '@inertiajs/react';
import {
    Globe2,
    GraduationCap,
    Layers,
    Pencil,
    Plus,
    Tags,
    Trash2,
    X,
} from 'lucide-react';
import { useState } from 'react';

import type {
    AdminReferenceDataProps,
    AdminReferenceRecord,
} from '@/types/domain';

type ReferenceKind = 'countries' | 'study-levels' | 'fields' | 'expertise-tags';

type Tab = {
    key: ReferenceKind;
    label: string;
    singular: string;
    icon: typeof Globe2;
    records: AdminReferenceRecord[];
};

const emptyValues = {
    name: '',
    iso2: '',
    iso3: '',
    slug: '',
    sort_order: '0',
    is_active: true,
};

export default function AdminReferenceData({
    countries,
    levels,
    fields,
    expertise,
    stats,
}: AdminReferenceDataProps) {
    const [active, setActive] = useState<ReferenceKind>('countries');

    const tabs: Tab[] = [
        {
            key: 'countries',
            label: `Countries (${stats.countries})`,
            singular: 'country',
            icon: Globe2,
            records: countries,
        },
        {
            key: 'study-levels',
            label: `Study levels (${stats.levels})`,
            singular: 'study level',
            icon: GraduationCap,
            records: levels,
        },
        {
            key: 'fields',
            label: `Fields of study (${stats.fields})`,
            singular: 'field of study',
            icon: Layers,
            records: fields,
        },
        {
            key: 'expertise-tags',
            label: `Expertise tags (${stats.expertise})`,
            singular: 'expertise tag',
            icon: Tags,
            records: expertise,
        },
    ];

    const current = tabs.find((tab) => tab.key === active) ?? tabs[0];

    return (
        <>
            <Head title="Reference data" />
            <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6 lg:p-8">
                <div className="mx-auto max-w-7xl space-y-7">
                    <header>
                        <p className="text-sm font-semibold text-scholarly-blue">
                            Shared catalogue
                        </p>
                        <h1 className="mt-2 font-display text-4xl tracking-[-0.03em] sm:text-5xl">
                            Reference data
                        </h1>
                        <p className="mt-3 max-w-2xl text-sm leading-6 text-scholarly-slate">
                            Manage the countries, study levels, fields, and
                            expertise tags that power scholarships and mentor
                            discovery.
                        </p>
                    </header>

                    <div className="flex gap-1 overflow-x-auto rounded-xl bg-white p-1 shadow-sm">
                        {tabs.map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setActive(tab.key)}
                                className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold whitespace-nowrap ${active === tab.key ? 'bg-scholarly-blue text-white' : 'text-scholarly-slate hover:text-scholarly-blue'}`}
                            >
                                <tab.icon className="size-3.5" />
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    <ReferenceManager
                        key={current.key}
                        kind={current.key}
                        label={current.singular}
                        records={current.records}
                    />
                </div>
            </div>
        </>
    );
}

function ReferenceManager({
    kind,
    label,
    records,
}: {
    kind: ReferenceKind;
    label: string;
    records: AdminReferenceRecord[];
}) {
    const [editing, setEditing] = useState<AdminReferenceRecord | null>(null);
    const [values, setValues] = useState(emptyValues);

    const reset = () => {
        setEditing(null);
        setValues(emptyValues);
    };

    const startEdit = (record: AdminReferenceRecord) => {
        setEditing(record);
        setValues({
            name: record.name,
            iso2: record.iso2 ?? '',
            iso3: record.iso3 ?? '',
            slug: record.slug ?? '',
            sort_order: String(record.sortOrder ?? 0),
            is_active: record.isActive ?? true,
        });
    };

    const submit = () => {
        const payload =
            kind === 'countries'
                ? {
                      name: values.name,
                      iso2: values.iso2,
                      iso3: values.iso3 || null,
                      is_active: values.is_active,
                  }
                : kind === 'expertise-tags'
                  ? { name: values.name, slug: values.slug || null }
                  : {
                        name: values.name,
                        slug: values.slug || null,
                        sort_order: Number(values.sort_order) || 0,
                    };

        if (editing !== null) {
            router.patch(
                `/admin-reference-data/${kind}/${editing.id}`,
                payload,
                {
                    preserveScroll: true,
                    onSuccess: reset,
                },
            );

            return;
        }

        router.post(`/admin-reference-data/${kind}`, payload, {
            preserveScroll: true,
            onSuccess: reset,
        });
    };

    const remove = (record: AdminReferenceRecord) => {
        if (!window.confirm(`Delete "${record.name}"?`)) {
            return;
        }

        router.delete(`/admin-reference-data/${kind}/${record.id}`, {
            preserveScroll: true,
        });
    };

    return (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <section className="rounded-2xl border border-scholarly-border bg-white p-5 shadow-sm sm:p-6">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[560px] text-left">
                        <thead>
                            <tr className="border-b border-scholarly-border text-[11px] font-bold tracking-[0.12em] text-scholarly-slate uppercase">
                                <th className="py-3">Name</th>
                                {kind === 'countries' && <th>ISO</th>}
                                {kind !== 'countries' &&
                                    kind !== 'expertise-tags' && <th>Order</th>}
                                {kind !== 'countries' && <th>Slug</th>}
                                <th>In use</th>
                                <th />
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-scholarly-border-soft">
                            {records.map((record) => (
                                <tr key={record.id} className="text-sm">
                                    <td className="py-3 font-semibold">
                                        {record.name}
                                        {kind === 'countries' &&
                                            record.isActive === false && (
                                                <span className="ml-2 rounded-full bg-scholarly-coral-soft px-2 py-0.5 text-[10px] font-bold text-scholarly-coral-dark">
                                                    Inactive
                                                </span>
                                            )}
                                    </td>
                                    {kind === 'countries' && (
                                        <td className="text-xs text-scholarly-slate">
                                            {record.iso2}
                                            {record.iso3
                                                ? ` / ${record.iso3}`
                                                : ''}
                                        </td>
                                    )}
                                    {kind !== 'countries' &&
                                        kind !== 'expertise-tags' && (
                                            <td className="text-xs text-scholarly-slate">
                                                {record.sortOrder}
                                            </td>
                                        )}
                                    {kind !== 'countries' && (
                                        <td className="text-xs text-scholarly-slate">
                                            {record.slug}
                                        </td>
                                    )}
                                    <td className="text-xs font-bold text-scholarly-slate">
                                        {record.usage}
                                    </td>
                                    <td className="text-right">
                                        <div className="inline-flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    startEdit(record)
                                                }
                                                className="inline-flex size-8 items-center justify-center rounded-lg border border-scholarly-border text-scholarly-slate hover:border-scholarly-blue hover:text-scholarly-blue"
                                                aria-label={`Edit ${record.name}`}
                                            >
                                                <Pencil className="size-3.5" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => remove(record)}
                                                disabled={record.usage > 0}
                                                title={
                                                    record.usage > 0
                                                        ? 'In use and cannot be deleted'
                                                        : 'Delete'
                                                }
                                                className="inline-flex size-8 items-center justify-center rounded-lg border border-scholarly-border text-scholarly-slate hover:border-scholarly-coral hover:text-scholarly-coral-dark disabled:cursor-not-allowed disabled:opacity-30"
                                                aria-label={`Delete ${record.name}`}
                                            >
                                                <Trash2 className="size-3.5" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {records.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="py-10 text-center text-sm text-scholarly-slate"
                                    >
                                        No {label} records yet.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>

            <section className="h-fit rounded-2xl border border-scholarly-border bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold">
                        {editing === null ? `Add ${label}` : `Edit ${label}`}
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
                    <Field
                        label="Name"
                        value={values.name}
                        onChange={(value) =>
                            setValues((current) => ({
                                ...current,
                                name: value,
                            }))
                        }
                    />
                    {kind === 'countries' && (
                        <>
                            <Field
                                label="ISO-2 code"
                                value={values.iso2}
                                maxLength={2}
                                onChange={(value) =>
                                    setValues((current) => ({
                                        ...current,
                                        iso2: value.toUpperCase(),
                                    }))
                                }
                            />
                            <Field
                                label="ISO-3 code (optional)"
                                value={values.iso3}
                                maxLength={3}
                                onChange={(value) =>
                                    setValues((current) => ({
                                        ...current,
                                        iso3: value.toUpperCase(),
                                    }))
                                }
                            />
                            <label className="flex items-center gap-2 text-xs font-semibold">
                                <input
                                    type="checkbox"
                                    checked={values.is_active}
                                    onChange={(event) =>
                                        setValues((current) => ({
                                            ...current,
                                            is_active: event.target.checked,
                                        }))
                                    }
                                />
                                Available for new scholarships
                            </label>
                        </>
                    )}
                    {kind !== 'countries' && (
                        <Field
                            label="Slug (optional)"
                            value={values.slug}
                            onChange={(value) =>
                                setValues((current) => ({
                                    ...current,
                                    slug: value,
                                }))
                            }
                        />
                    )}
                    {kind !== 'countries' && kind !== 'expertise-tags' && (
                        <Field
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
                    )}
                    <button
                        type="button"
                        onClick={submit}
                        disabled={values.name.trim() === ''}
                        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-scholarly-blue text-xs font-bold text-white hover:bg-scholarly-blue-dark disabled:opacity-40"
                    >
                        {editing === null ? (
                            <>
                                <Plus className="size-4" /> Add {label}
                            </>
                        ) : (
                            'Save changes'
                        )}
                    </button>
                </div>
            </section>
        </div>
    );
}

function Field({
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

AdminReferenceData.layout = () => ({
    breadcrumbs: [{ title: 'Reference data', href: '/admin-reference-data' }],
});
