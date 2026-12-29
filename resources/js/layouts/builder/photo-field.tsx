import { useRef, useState } from 'react';

import { removePhoto, uploadPhoto } from '@/lib/builder/photo';

type Props = {
    documentId: number;
    photoUrl: string | null;
    onPhoto: (url: string | null) => void;
    isShown: boolean;
    onShown: (isShown: boolean) => void;
};

const buttonClass =
    'inline-flex h-9 items-center rounded-lg border border-scholarly-border px-3 text-xs font-bold text-scholarly-blue transition hover:border-scholarly-blue disabled:opacity-50';

/** An optional photograph for a CV. */
export default function PhotoField({
    documentId,
    photoUrl,
    onPhoto,
    isShown,
    onShown,
}: Props) {
    const input = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const run = async (task: Promise<string | null>, problem: string) => {
        setBusy(true);
        setError(null);

        try {
            onPhoto(await task);
        } catch {
            setError(problem);
        }

        setBusy(false);
    };

    return (
        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-scholarly-border p-4">
            {photoUrl && (
                <img
                    src={photoUrl}
                    alt="Your photograph"
                    className="size-16 rounded-lg object-cover"
                />
            )}
            <div className="min-w-0 flex-1">
                <p className="text-sm font-bold">Photograph (optional)</p>
                <p className="mt-0.5 text-xs leading-5 text-scholarly-slate">
                    Many universities ask for a CV without one. Check their
                    instructions first.
                </p>
                {photoUrl && (
                    <label className="mt-2 flex items-center gap-2 text-sm">
                        <input
                            type="checkbox"
                            checked={isShown}
                            onChange={(event) => onShown(event.target.checked)}
                            className="size-4 accent-scholarly-blue"
                        />
                        Show it on this CV
                    </label>
                )}
                {error && (
                    <p
                        role="alert"
                        className="mt-1 text-xs text-scholarly-coral-dark"
                    >
                        {error}
                    </p>
                )}
            </div>
            <div className="flex gap-2">
                <input
                    ref={input}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    aria-label="Choose a photograph"
                    onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = '';

                        if (file) {
                            void run(
                                uploadPhoto(documentId, file),
                                'That picture could not be used. Try a JPEG or PNG file.',
                            );
                        }
                    }}
                />
                <button
                    type="button"
                    disabled={busy}
                    onClick={() => input.current?.click()}
                    className={buttonClass}
                >
                    {busy
                        ? 'Working…'
                        : photoUrl
                          ? 'Change photo'
                          : 'Add photo'}
                </button>
                {photoUrl && (
                    <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                            void run(
                                removePhoto(documentId),
                                'The photograph could not be removed. Try again.',
                            )
                        }
                        className={buttonClass}
                    >
                        Remove photo
                    </button>
                )}
            </div>
        </div>
    );
}
