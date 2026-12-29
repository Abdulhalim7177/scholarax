import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, CheckCheck, Search, Save, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';

import { confirmAction } from '@/components/confirm-dialog';
import { Checkbox } from '@/components/ui/checkbox';
import type {
    AdminScholarshipFormProps,
    AdminScholarshipFormValues,
    ScholarshipOption,
} from '@/types/domain';

const emptyForm: AdminScholarshipFormValues = {
    title: '',
    provider: '',
    summary: '',
    description: '',
    host_country_id: '',
    funding_type: 'fully_funded',
    deadline_at: '',
    application_url: '',
    eligibility: '',
    required_documents: '',
    status: 'pending',
    is_featured: false,
    study_level_ids: [],
    field_of_study_ids: [],
    eligible_country_ids: [],
};

type MultiSelectListProps = {
    title: string;
    description: string;
    options: ScholarshipOption[];
    selectedValues: string[];
    onToggle: (value: string) => void;
    error?: string;
    optional?: boolean;
};

function MultiSelectList({
    title,
    description,
    options,
    selectedValues,
    onToggle,
    error,
    optional = false,
}: MultiSelectListProps) {
    const errorId = `${title.toLowerCase().replaceAll(' ', '-')}-error`;

    return (
        <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-6">
            <fieldset aria-describedby={error ? errorId : undefined}>
                <legend className="text-lg font-bold">{title}</legend>
                <p className="mt-1 text-xs text-scholarly-slate">
                    {description}
                </p>
                {options.length > 0 ? (
                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {options.map((option) => {
                            const inputId = `${errorId}-${option.value}`;

                            return (
                                <label
                                    key={option.value}
                                    htmlFor={inputId}
                                    className="flex cursor-pointer items-center gap-3 rounded-xl border border-scholarly-border bg-scholarly-blue-white px-3 py-2.5 text-sm font-semibold transition hover:border-scholarly-blue hover:bg-scholarly-blue-soft has-[:focus-visible]:border-scholarly-blue has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-scholarly-blue-soft"
                                >
                                    <Checkbox
                                        id={inputId}
                                        checked={selectedValues.includes(
                                            option.value,
                                        )}
                                        onCheckedChange={() =>
                                            onToggle(option.value)
                                        }
                                    />
                                    <span>{option.label}</span>
                                </label>
                            );
                        })}
                    </div>
                ) : (
                    <p className="mt-4 rounded-xl border border-dashed border-scholarly-border-strong bg-scholarly-blue-white px-4 py-3 text-sm text-scholarly-slate">
                        No {title.toLowerCase()} are available yet. Add the
                        reference data before creating a scholarship.
                    </p>
                )}
                {optional && (
                    <p className="mt-3 text-xs text-scholarly-slate">
                        Optional — leave every option unchecked when this
                        scholarship has no restriction.
                    </p>
                )}
                {error && (
                    <p
                        id={errorId}
                        className="mt-2 text-xs text-scholarly-coral-dark"
                    >
                        {error}
                    </p>
                )}
            </fieldset>
        </section>
    );
}

const countryRegions = [
    'Africa',
    'America',
    'Asia',
    'Europe',
    'Oceania',
] as const;

type CountryMultiSelectProps = {
    options: ScholarshipOption[];
    selectedValues: string[];
    onToggle: (value: string) => void;
    onSetSelected: (values: string[]) => void;
};

function CountryMultiSelect({
    options,
    selectedValues,
    onToggle,
    onSetSelected,
}: CountryMultiSelectProps) {
    const [query, setQuery] = useState('');
    const [region, setRegion] = useState<
        (typeof countryRegions)[number] | 'All'
    >('All');

    const filteredOptions = useMemo(() => {
        const normalizedQuery = query.trim().toLowerCase();

        return options.filter((option) => {
            const matchesRegion = region === 'All' || option.region === region;
            const matchesQuery =
                normalizedQuery === '' ||
                option.label.toLowerCase().includes(normalizedQuery);

            return matchesRegion && matchesQuery;
        });
    }, [options, query, region]);

    const selectVisible = () => {
        onSetSelected([
            ...new Set([
                ...selectedValues,
                ...filteredOptions.map((option) => option.value),
            ]),
        ]);
    };

    const clearAll = () => {
        onSetSelected([]);
    };

    return (
        <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-6">
            <fieldset>
                <legend className="text-lg font-bold">
                    Eligible applicant countries
                </legend>
                <p className="mt-1 text-xs text-scholarly-slate">
                    Search countries or select a region. You can still choose
                    individual countries.
                </p>

                <div className="mt-4 flex flex-col gap-3 lg:flex-row">
                    <label className="relative block flex-1">
                        <span className="sr-only">Search countries</span>
                        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-scholarly-slate-light" />
                        <input
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="Search countries…"
                            className="h-11 w-full rounded-lg border border-scholarly-border bg-scholarly-blue-white pr-3 pl-9 text-sm text-scholarly-navy outline-none focus:border-scholarly-blue focus:ring-4 focus:ring-scholarly-blue-soft"
                        />
                    </label>
                    <select
                        aria-label="Region"
                        value={region}
                        onChange={(event) =>
                            setRegion(event.target.value as typeof region)
                        }
                        className="h-11 rounded-lg border border-scholarly-border bg-scholarly-blue-white px-3 text-sm text-scholarly-navy outline-none focus:border-scholarly-blue focus:ring-4 focus:ring-scholarly-blue-soft"
                    >
                        <option value="All">All regions</option>
                        {countryRegions.map((item) => (
                            <option key={item} value={item}>
                                {item}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={selectVisible}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-scholarly-blue/30 bg-scholarly-blue-soft px-3 py-2 text-xs font-bold whitespace-nowrap text-scholarly-blue-dark transition hover:bg-scholarly-blue hover:text-white"
                    >
                        <CheckCheck className="size-3.5" />
                        Select {region === 'All' ? 'visible' : region}
                    </button>
                    <button
                        type="button"
                        onClick={clearAll}
                        disabled={selectedValues.length === 0}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-scholarly-border px-3 py-2 text-xs font-bold whitespace-nowrap text-scholarly-slate transition hover:border-scholarly-coral-dark hover:text-scholarly-coral-dark disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <X className="size-3.5" />
                        Clear all
                    </button>
                    <span className="text-xs text-scholarly-slate">
                        {selectedValues.length} selected ·{' '}
                        {filteredOptions.length} shown
                    </span>
                </div>

                {selectedValues.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                        {options
                            .filter((option) =>
                                selectedValues.includes(option.value),
                            )
                            .map((option) => (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => onToggle(option.value)}
                                    className="inline-flex w-fit shrink-0 items-center gap-1 rounded-full bg-scholarly-blue-soft px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-scholarly-blue-dark"
                                >
                                    {option.label}
                                    <X className="size-3" />
                                </button>
                            ))}
                    </div>
                )}

                <div className="mt-4 grid max-h-96 grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2">
                    {filteredOptions.map((option) => (
                        <label
                            key={option.value}
                            className="flex cursor-pointer items-center gap-3 rounded-xl border border-scholarly-border bg-scholarly-blue-white px-3 py-2.5 text-sm font-semibold transition hover:border-scholarly-blue hover:bg-scholarly-blue-soft"
                        >
                            <Checkbox
                                checked={selectedValues.includes(option.value)}
                                onCheckedChange={() => onToggle(option.value)}
                            />
                            <span>{option.label}</span>
                        </label>
                    ))}
                </div>
                <p className="mt-3 text-xs text-scholarly-slate">
                    Optional — leave every option unchecked when this
                    scholarship has no restriction.
                </p>
            </fieldset>
        </section>
    );
}

export default function AdminScholarshipsForm({
    scholarship,
    options,
}: AdminScholarshipFormProps) {
    const form = useForm<AdminScholarshipFormValues>(
        scholarship
            ? {
                  title: scholarship.title,
                  provider: scholarship.provider,
                  summary: scholarship.summary,
                  description: scholarship.description,
                  host_country_id: scholarship.host_country_id,
                  funding_type: scholarship.funding_type,
                  deadline_at: scholarship.deadline_at,
                  application_url: scholarship.application_url,
                  eligibility: scholarship.eligibility,
                  required_documents: scholarship.required_documents,
                  status: scholarship.status,
                  is_featured: scholarship.is_featured,
                  study_level_ids: scholarship.study_level_ids,
                  field_of_study_ids: scholarship.field_of_study_ids,
                  eligible_country_ids: scholarship.eligible_country_ids,
              }
            : emptyForm,
    );

    const toggleRelationship = (
        key: 'study_level_ids' | 'field_of_study_ids' | 'eligible_country_ids',
        value: string,
    ) => {
        const current = form.data[key];

        form.setData(
            key,
            current.includes(value)
                ? current.filter((item) => item !== value)
                : [...current, value],
        );
    };

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        form.transform((data) => ({
            ...data,
            required_documents: data.required_documents
                .split('\n')
                .map((line) => line.trim())
                .filter(Boolean),
        }));

        if (scholarship) {
            form.patch(`/admin-scholarships/${scholarship.slug}`, {
                preserveScroll: true,
            });

            return;
        }

        form.post('/admin-scholarships', { preserveScroll: true });
    };

    const destroy = async () => {
        if (!scholarship) {
            return;
        }

        if (
            !(await confirmAction({
                title: `Delete “${scholarship.title}”?`,
                description: `This can be restored by an administrator later.`,
            }))
        ) {
            return;
        }

        router.delete(`/admin-scholarships/${scholarship.slug}`);
    };

    const inputClass =
        'mt-1.5 h-11 w-full rounded-lg border border-scholarly-border bg-scholarly-blue-white px-3 text-sm text-scholarly-navy outline-none focus:border-scholarly-blue focus:ring-4 focus:ring-scholarly-blue-soft';
    const textAreaClass =
        'mt-1.5 w-full rounded-lg border border-scholarly-border bg-scholarly-blue-white px-3 py-2.5 text-sm leading-6 text-scholarly-navy outline-none focus:border-scholarly-blue focus:ring-4 focus:ring-scholarly-blue-soft';
    const labelClass = 'text-xs font-bold text-scholarly-slate';

    return (
        <>
            <Head
                title={
                    scholarship ? 'Edit scholarship' : 'Add a new scholarship'
                }
            />
            <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6 lg:p-8">
                <div className="mx-auto max-w-6xl space-y-6">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <Link
                                href="/admin-scholarships"
                                className="inline-flex items-center gap-2 text-sm font-semibold text-scholarly-blue hover:text-scholarly-blue-dark"
                            >
                                <ArrowLeft className="size-4" /> Back to
                                scholarships
                            </Link>
                            <h1 className="mt-3 font-display text-3xl leading-tight tracking-[-0.02em] sm:text-4xl">
                                {scholarship
                                    ? 'Edit scholarship'
                                    : 'Add a new scholarship'}
                            </h1>
                            <p className="mt-2 text-sm leading-6 text-scholarly-slate">
                                Changes are saved to the database and reflected
                                across student pages immediately.
                            </p>
                        </div>
                        {scholarship && (
                            <button
                                type="button"
                                onClick={destroy}
                                className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-xl border border-scholarly-coral-dark/30 px-4 text-sm font-bold whitespace-nowrap text-scholarly-coral-dark transition hover:bg-scholarly-coral-soft sm:self-auto"
                            >
                                <Trash2 className="size-4" /> Delete
                            </button>
                        )}
                    </div>

                    {scholarship?.status === 'live' && (
                        <section
                            aria-labelledby="listing-check"
                            className={`flex flex-col gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center sm:justify-between ${scholarship.checkReasons.length > 0 ? 'border-scholarly-gold bg-scholarly-gold-soft' : 'border-scholarly-border bg-scholarly-surface'}`}
                        >
                            <div className="text-sm leading-6">
                                <h2 id="listing-check" className="font-bold">
                                    {scholarship.checkedOn
                                        ? `Last checked on ${scholarship.checkedOn}`
                                        : 'Not checked yet'}
                                </h2>
                                <p>
                                    {scholarship.checkReasons.length > 0
                                        ? scholarship.checkReasons.join(' ')
                                        : 'Students see this date on the listing.'}
                                </p>
                                <p className="mt-1 flex flex-wrap gap-x-4 font-bold text-scholarly-blue">
                                    {scholarship.application_url && (
                                        <a
                                            href={scholarship.application_url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="hover:underline"
                                        >
                                            Open the official page
                                        </a>
                                    )}
                                    <Link
                                        href="/admin-moderation"
                                        className="hover:underline"
                                    >
                                        See reports
                                    </Link>
                                </p>
                            </div>
                            <button
                                type="button"
                                disabled={form.isDirty}
                                title={
                                    form.isDirty
                                        ? 'Save your changes first'
                                        : undefined
                                }
                                onClick={() =>
                                    router.post(
                                        `/admin-scholarships/${scholarship.slug}/check`,
                                        {},
                                        { preserveScroll: true },
                                    )
                                }
                                className="h-11 shrink-0 rounded-xl bg-scholarly-blue px-5 text-sm font-bold text-white hover:bg-scholarly-blue-dark disabled:opacity-50"
                            >
                                Mark as checked
                            </button>
                        </section>
                    )}

                    <form
                        onSubmit={submit}
                        className="grid grid-cols-1 gap-6 lg:grid-cols-3"
                    >
                        <div className="space-y-6 lg:col-span-2">
                            <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-6">
                                <h2 className="text-lg font-bold">
                                    Opportunity details
                                </h2>
                                <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
                                    <label className="block sm:col-span-2">
                                        <span className={labelClass}>
                                            Title
                                        </span>
                                        <input
                                            value={form.data.title}
                                            onChange={(event) =>
                                                form.setData(
                                                    'title',
                                                    event.target.value,
                                                )
                                            }
                                            className={inputClass}
                                        />
                                        {form.errors.title && (
                                            <p className="mt-1 text-xs text-scholarly-coral-dark">
                                                {form.errors.title}
                                            </p>
                                        )}
                                    </label>
                                    <label className="block">
                                        <span className={labelClass}>
                                            Provider
                                        </span>
                                        <input
                                            value={form.data.provider}
                                            onChange={(event) =>
                                                form.setData(
                                                    'provider',
                                                    event.target.value,
                                                )
                                            }
                                            className={inputClass}
                                        />
                                        {form.errors.provider && (
                                            <p className="mt-1 text-xs text-scholarly-coral-dark">
                                                {form.errors.provider}
                                            </p>
                                        )}
                                    </label>
                                    <label className="block">
                                        <span className={labelClass}>
                                            Host country
                                        </span>
                                        <select
                                            value={form.data.host_country_id}
                                            onChange={(event) =>
                                                form.setData(
                                                    'host_country_id',
                                                    event.target.value,
                                                )
                                            }
                                            className={inputClass}
                                        >
                                            <option value="">
                                                Multiple countries
                                            </option>
                                            {options.countries.map((option) => (
                                                <option
                                                    key={option.value}
                                                    value={option.value}
                                                >
                                                    {option.label}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                    <label className="block sm:col-span-2">
                                        <span className={labelClass}>
                                            Short summary
                                        </span>
                                        <textarea
                                            value={form.data.summary}
                                            onChange={(event) =>
                                                form.setData(
                                                    'summary',
                                                    event.target.value,
                                                )
                                            }
                                            rows={3}
                                            className={textAreaClass}
                                        />
                                        {form.errors.summary && (
                                            <p className="mt-1 text-xs text-scholarly-coral-dark">
                                                {form.errors.summary}
                                            </p>
                                        )}
                                    </label>
                                    <label className="block sm:col-span-2">
                                        <span className={labelClass}>
                                            Full description
                                        </span>
                                        <textarea
                                            value={form.data.description}
                                            onChange={(event) =>
                                                form.setData(
                                                    'description',
                                                    event.target.value,
                                                )
                                            }
                                            rows={7}
                                            className={textAreaClass}
                                        />
                                        {form.errors.description && (
                                            <p className="mt-1 text-xs text-scholarly-coral-dark">
                                                {form.errors.description}
                                            </p>
                                        )}
                                    </label>
                                    <label className="block sm:col-span-2">
                                        <span className={labelClass}>
                                            Eligibility
                                        </span>
                                        <textarea
                                            value={form.data.eligibility}
                                            onChange={(event) =>
                                                form.setData(
                                                    'eligibility',
                                                    event.target.value,
                                                )
                                            }
                                            rows={4}
                                            className={textAreaClass}
                                        />
                                    </label>
                                    <label className="block sm:col-span-2">
                                        <span className={labelClass}>
                                            Required documents (one per line)
                                        </span>
                                        <textarea
                                            value={form.data.required_documents}
                                            onChange={(event) =>
                                                form.setData(
                                                    'required_documents',
                                                    event.target.value,
                                                )
                                            }
                                            rows={4}
                                            className={textAreaClass}
                                        />
                                    </label>
                                </div>
                            </section>

                            <MultiSelectList
                                title="Study levels"
                                description="Select every level this scholarship supports."
                                options={options.levels}
                                selectedValues={form.data.study_level_ids}
                                onToggle={(value) =>
                                    toggleRelationship('study_level_ids', value)
                                }
                                error={form.errors.study_level_ids}
                            />

                            <MultiSelectList
                                title="Fields of study"
                                description="Choose the disciplines this opportunity accepts."
                                options={options.fields}
                                selectedValues={form.data.field_of_study_ids}
                                onToggle={(value) =>
                                    toggleRelationship(
                                        'field_of_study_ids',
                                        value,
                                    )
                                }
                                error={form.errors.field_of_study_ids}
                            />

                            <CountryMultiSelect
                                options={options.countries}
                                selectedValues={form.data.eligible_country_ids}
                                onToggle={(value) =>
                                    toggleRelationship(
                                        'eligible_country_ids',
                                        value,
                                    )
                                }
                                onSetSelected={(values) =>
                                    form.setData('eligible_country_ids', values)
                                }
                            />
                        </div>

                        <aside className="space-y-6">
                            <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-6">
                                <h2 className="text-lg font-bold">
                                    Publishing
                                </h2>
                                <div className="mt-5 space-y-4">
                                    <label className="block">
                                        <span className={labelClass}>
                                            Status
                                        </span>
                                        <select
                                            value={form.data.status}
                                            onChange={(event) =>
                                                form.setData(
                                                    'status',
                                                    event.target
                                                        .value as AdminScholarshipFormValues['status'],
                                                )
                                            }
                                            className={inputClass}
                                        >
                                            {options.statuses.map((option) => (
                                                <option
                                                    key={option.value}
                                                    value={option.value}
                                                >
                                                    {option.label}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                    <label className="block">
                                        <span className={labelClass}>
                                            Funding type
                                        </span>
                                        <select
                                            value={form.data.funding_type}
                                            onChange={(event) =>
                                                form.setData(
                                                    'funding_type',
                                                    event.target
                                                        .value as AdminScholarshipFormValues['funding_type'],
                                                )
                                            }
                                            className={inputClass}
                                        >
                                            {options.fundingTypes.map(
                                                (option) => (
                                                    <option
                                                        key={option.value}
                                                        value={option.value}
                                                    >
                                                        {option.label}
                                                    </option>
                                                ),
                                            )}
                                        </select>
                                    </label>
                                    <label className="block">
                                        <span className={labelClass}>
                                            Deadline
                                        </span>
                                        <input
                                            type="date"
                                            value={form.data.deadline_at}
                                            onChange={(event) =>
                                                form.setData(
                                                    'deadline_at',
                                                    event.target.value,
                                                )
                                            }
                                            className={inputClass}
                                        />
                                        {form.errors.deadline_at && (
                                            <p className="mt-1 text-xs text-scholarly-coral-dark">
                                                {form.errors.deadline_at}
                                            </p>
                                        )}
                                    </label>
                                    <label className="block">
                                        <span className={labelClass}>
                                            Official link
                                        </span>
                                        <input
                                            type="url"
                                            value={form.data.application_url}
                                            onChange={(event) =>
                                                form.setData(
                                                    'application_url',
                                                    event.target.value,
                                                )
                                            }
                                            className={inputClass}
                                        />
                                        {form.errors.application_url && (
                                            <p className="mt-1 text-xs text-scholarly-coral-dark">
                                                {form.errors.application_url}
                                            </p>
                                        )}
                                    </label>
                                    <label className="flex items-center gap-3 rounded-xl border border-scholarly-border bg-scholarly-blue-white px-3 py-3 text-sm font-semibold">
                                        <input
                                            type="checkbox"
                                            checked={form.data.is_featured}
                                            onChange={(event) =>
                                                form.setData(
                                                    'is_featured',
                                                    event.target.checked,
                                                )
                                            }
                                            className="size-4 accent-scholarly-blue"
                                        />
                                        Feature on the home page
                                    </label>
                                </div>
                            </section>

                            <button
                                type="submit"
                                disabled={form.processing}
                                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-scholarly-blue px-4 text-sm font-bold whitespace-nowrap text-white transition hover:bg-scholarly-blue-dark disabled:opacity-60"
                            >
                                <Save className="size-4" />
                                {form.processing
                                    ? 'Saving…'
                                    : scholarship
                                      ? 'Save changes'
                                      : 'Create scholarship'}
                            </button>
                            <p className="text-center text-xs leading-5 text-scholarly-slate">
                                Saving updates the live database immediately.
                                Students only see scholarships with a live
                                status.
                            </p>
                        </aside>
                    </form>
                </div>
            </div>
        </>
    );
}

AdminScholarshipsForm.layout = (props: AdminScholarshipFormProps) => ({
    breadcrumbs: [
        { title: 'Scholarships', href: '/admin-scholarships' },
        {
            title: props.scholarship ? 'Edit scholarship' : 'Add scholarship',
            href: props.scholarship
                ? `/admin-scholarships/${props.scholarship.slug}/edit`
                : '/admin-scholarships/create',
        },
    ],
});
