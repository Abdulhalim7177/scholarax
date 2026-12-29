import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';

type Topic = {
    value: string;
    label: string;
    description: string;
    enabled: boolean;
};

export default function EmailSettings({ topics }: { topics: Topic[] }) {
    const form = useForm({
        topics: topics
            .filter((topic) => topic.enabled)
            .map((topic) => topic.value),
    });

    const toggle = (value: string, checked: boolean) =>
        form.setData(
            'topics',
            checked
                ? [...form.data.topics, value]
                : form.data.topics.filter((topic) => topic !== value),
        );

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        form.put('/settings/emails', { preserveScroll: true });
    };

    return (
        <>
            <Head title="Email settings" />

            <h1 className="sr-only">Email settings</h1>

            <form onSubmit={submit} className="space-y-6">
                <Heading
                    variant="small"
                    title="Emails"
                    description="Choose what we email you about. Everything still appears in your notifications, and we always email you about your sign-in and security."
                />
                {topics.length > 0 ? (
                    <>
                        <div className="space-y-5">
                            {topics.map((topic) => (
                                <div
                                    key={topic.value}
                                    className="flex items-start gap-3"
                                >
                                    <Checkbox
                                        id={`topic-${topic.value}`}
                                        className="mt-1"
                                        checked={form.data.topics.includes(
                                            topic.value,
                                        )}
                                        onCheckedChange={(checked) =>
                                            toggle(
                                                topic.value,
                                                checked === true,
                                            )
                                        }
                                        aria-describedby={`topic-${topic.value}-description`}
                                    />
                                    <div>
                                        <label
                                            htmlFor={`topic-${topic.value}`}
                                            className="text-sm font-bold"
                                        >
                                            {topic.label}
                                        </label>
                                        <p
                                            id={`topic-${topic.value}-description`}
                                            className="text-sm text-scholarly-slate"
                                        >
                                            {topic.description}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <InputError message={form.errors.topics} />
                        <Button type="submit" disabled={form.processing}>
                            Save
                        </Button>
                    </>
                ) : (
                    <p className="text-sm text-scholarly-slate">
                        There are no optional emails for administrators.
                    </p>
                )}
            </form>
        </>
    );
}

EmailSettings.layout = {
    breadcrumbs: [{ title: 'Email settings', href: '/settings/emails' }],
};
