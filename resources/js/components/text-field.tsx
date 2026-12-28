import type { ComponentProps, ReactNode, Ref } from 'react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

type Props = Omit<ComponentProps<'input'>, 'id'> & {
    name: string;
    label: string;
    id?: string;
    hint?: ReactNode;
    error?: string;
    ref?: Ref<HTMLInputElement>;
};

/**
 * A labelled input whose hint and error are announced with it.
 */
export default function TextField({
    name,
    label,
    id = name,
    hint,
    error,
    type = 'text',
    className,
    ...props
}: Props) {
    const describedBy =
        [hint && `${id}-hint`, error && `${id}-error`]
            .filter(Boolean)
            .join(' ') || undefined;

    const field = {
        ...props,
        id,
        name,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': describedBy,
        className: cn('h-11 bg-scholarly-surface', className),
    };

    return (
        <div className="grid gap-2">
            <Label htmlFor={id}>{label}</Label>
            {type === 'password' ? (
                <PasswordInput {...field} />
            ) : (
                <Input type={type} {...field} />
            )}
            {hint && (
                <p
                    id={`${id}-hint`}
                    className="text-xs leading-5 text-scholarly-slate"
                >
                    {hint}
                </p>
            )}
            <InputError id={`${id}-error`} role="alert" message={error} />
        </div>
    );
}
