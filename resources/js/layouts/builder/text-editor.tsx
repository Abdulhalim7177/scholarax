import { countCharacters, countWords } from '@/lib/builder/text';
import { controlClass } from './field-input';

type Props = {
    id: string;
    label: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    maxLength?: number;
    tall?: boolean;
};

/** A long text with its own word and character count. */
export default function TextEditor({
    id,
    label,
    value,
    onChange,
    placeholder,
    maxLength = 50_000,
    tall = false,
}: Props) {
    const words = countWords(value);
    const characters = countCharacters(value);

    return (
        <div>
            <label
                htmlFor={id}
                className="text-xs font-bold text-scholarly-slate"
            >
                {label}
            </label>
            <textarea
                id={id}
                value={value}
                maxLength={maxLength}
                placeholder={placeholder}
                onChange={(event) => onChange(event.target.value)}
                className={`${controlClass} mt-1.5 field-sizing-content resize-y py-3 text-[15px] leading-7 ${tall ? 'min-h-96' : 'min-h-56'}`}
            />
            <p className="mt-1 text-xs text-scholarly-slate">
                {words.toLocaleString()} {words === 1 ? 'word' : 'words'},{' '}
                {characters.toLocaleString()} characters without spaces
            </p>
        </div>
    );
}
