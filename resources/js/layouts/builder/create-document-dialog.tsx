import { useForm } from '@inertiajs/react';

import InputError from '@/components/input-error';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import type { BuilderMode, BuilderTemplate } from '@/types/builder';
import { controlClass } from './field-input';

type Props = {
    mode: BuilderMode;
    templates: BuilderTemplate[];
    /** The template the student picked, or null while the dialog is closed. */
    template: BuilderTemplate | null;
    onClose: () => void;
};

/** Names a new document before it is made. */
export default function CreateDocumentDialog({
    mode,
    templates,
    template,
    onClose,
}: Props) {
    return (
        <Dialog
            open={template !== null}
            onOpenChange={(isOpen) => !isOpen && onClose()}
        >
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>
                        {mode === 'cv' ? 'Create a CV' : 'Create a statement'}
                    </DialogTitle>
                    <DialogDescription>
                        Only you see the name. You can change it and the
                        template at any time.
                    </DialogDescription>
                </DialogHeader>
                {template && (
                    <CreateForm
                        mode={mode}
                        templates={templates}
                        template={template}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
}

function CreateForm({
    mode,
    templates,
    template,
}: {
    mode: BuilderMode;
    templates: BuilderTemplate[];
    template: BuilderTemplate;
}) {
    const form = useForm({
        type: mode,
        title: '',
        builder_template_id: template.id,
        use_profile: mode === 'cv',
    });

    return (
        <form
            className="space-y-4"
            onSubmit={(event) => {
                event.preventDefault();
                form.post('/cv-sop-builder/documents');
            }}
        >
            <label className="block">
                <span className="text-xs font-bold text-scholarly-slate">
                    Name
                </span>
                <input
                    value={form.data.title}
                    maxLength={120}
                    placeholder={
                        mode === 'cv'
                            ? 'For example “Research CV”'
                            : 'For example “MSc statement for Leeds”'
                    }
                    onChange={(event) =>
                        form.setData('title', event.target.value)
                    }
                    className={`${controlClass} mt-1.5 h-11`}
                />
                <InputError message={form.errors.title} className="mt-1" />
            </label>
            <label className="block">
                <span className="text-xs font-bold text-scholarly-slate">
                    Template
                </span>
                <select
                    value={form.data.builder_template_id}
                    onChange={(event) =>
                        form.setData(
                            'builder_template_id',
                            Number(event.target.value),
                        )
                    }
                    className={`${controlClass} mt-1.5 h-11`}
                >
                    {templates.map((option) => (
                        <option key={option.id} value={option.id}>
                            {option.name}
                        </option>
                    ))}
                </select>
                <InputError
                    message={form.errors.builder_template_id}
                    className="mt-1"
                />
            </label>
            {mode === 'cv' && (
                <label className="flex items-start gap-2 text-sm leading-6">
                    <input
                        type="checkbox"
                        checked={form.data.use_profile}
                        onChange={(event) =>
                            form.setData('use_profile', event.target.checked)
                        }
                        className="mt-1 size-4 accent-scholarly-blue"
                    />
                    Fill in what my profile already has, such as education
                </label>
            )}
            <div className="flex justify-end">
                <button
                    type="submit"
                    disabled={form.processing}
                    className="inline-flex h-11 items-center rounded-xl bg-scholarly-blue px-5 text-sm font-bold text-white transition hover:bg-scholarly-blue-hover disabled:opacity-60"
                >
                    {form.processing
                        ? 'Creating…'
                        : mode === 'cv'
                          ? 'Create CV'
                          : 'Create statement'}
                </button>
            </div>
        </form>
    );
}
