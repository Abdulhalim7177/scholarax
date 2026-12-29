import { useForm } from '@inertiajs/react';
import { Flag } from 'lucide-react';
import type { FormEvent } from 'react';
import { useId, useState } from 'react';

import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import type { ReportableType } from '@/types/domain';

const reasons = [
    { value: 'spam', label: 'Spam or misleading' },
    { value: 'harassment', label: 'Harassment' },
    { value: 'misinformation', label: 'Incorrect information' },
    { value: 'inappropriate', label: 'Inappropriate content' },
    { value: 'other', label: 'Something else' },
];

type Props = {
    type: ReportableType;
    id: number;
    label?: string;
    title?: string;
    description?: string;
    defaultReason?: string;
    detailsPlaceholder?: string;
    className?: string;
};

export default function ReportButton({
    type,
    id,
    label = 'Report',
    title = `Report this ${type}`,
    description = 'Our moderation team reviews every report. The other person is not told who sent it.',
    defaultReason = 'spam',
    detailsPlaceholder,
    className = 'text-xs font-semibold text-scholarly-slate-light hover:text-scholarly-coral-dark',
}: Props) {
    const [open, setOpen] = useState(false);
    const fieldId = useId();
    const form = useForm({ type, id, reason: defaultReason, details: '' });

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        form.post('/content-reports', {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => {
                setOpen(false);
                form.reset();
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <button
                    type="button"
                    className={`inline-flex items-center gap-1 ${className}`}
                >
                    <Flag className="size-3" /> {label}
                </button>
            </DialogTrigger>
            <DialogContent>
                <form onSubmit={submit} className="space-y-4">
                    <DialogHeader>
                        <DialogTitle>{title}</DialogTitle>
                        <DialogDescription>{description}</DialogDescription>
                    </DialogHeader>
                    <div>
                        <label
                            htmlFor={`${fieldId}-reason`}
                            className="text-xs font-bold"
                        >
                            Reason
                        </label>
                        <select
                            id={`${fieldId}-reason`}
                            value={form.data.reason}
                            onChange={(event) =>
                                form.setData('reason', event.target.value)
                            }
                            className="mt-1 h-10 w-full rounded-lg border border-scholarly-border bg-scholarly-surface px-3 text-sm outline-none focus:border-scholarly-blue"
                        >
                            {reasons.map((reason) => (
                                <option key={reason.value} value={reason.value}>
                                    {reason.label}
                                </option>
                            ))}
                        </select>
                        <InputError
                            message={form.errors.reason}
                            className="mt-1"
                        />
                    </div>
                    <div>
                        <label
                            htmlFor={`${fieldId}-details`}
                            className="text-xs font-bold"
                        >
                            Details (optional)
                        </label>
                        <textarea
                            id={`${fieldId}-details`}
                            value={form.data.details}
                            onChange={(event) =>
                                form.setData('details', event.target.value)
                            }
                            rows={3}
                            maxLength={1000}
                            placeholder={detailsPlaceholder}
                            className="mt-1 w-full rounded-lg border border-scholarly-border bg-scholarly-surface p-3 text-sm outline-none focus:border-scholarly-blue"
                        />
                        <InputError
                            message={form.errors.details}
                            className="mt-1"
                        />
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setOpen(false)}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            Send report
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
