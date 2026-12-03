import { useEffect, useRef, useState } from 'react';

export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export default function ImageUploadField({
    id = 'image',
    label = 'Image',
    hint = 'JPG, PNG or WebP · up to 5 MB',
    value,
    existingUrl,
    onChange,
    disabled = false,
}) {
    const inputRef = useRef(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!value) {
            setPreviewUrl(null);
            return undefined;
        }

        const url = URL.createObjectURL(value);
        setPreviewUrl(url);

        return () => URL.revokeObjectURL(url);
    }, [value]);

    const shownUrl = previewUrl || existingUrl || null;

    function acceptFile(file) {
        setError('');

        if (!file) {
            onChange(null);
            return;
        }

        if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
            setError('Use a JPG, PNG or WebP image.');
            if (inputRef.current) inputRef.current.value = '';
            return;
        }

        if (file.size > MAX_IMAGE_BYTES) {
            setError('Image must be 5 MB or smaller.');
            if (inputRef.current) inputRef.current.value = '';
            return;
        }

        onChange(file);
    }

    return (
        <div>
            <label htmlFor={id} className="mb-1.5 block text-[12.5px] font-bold text-ink">
                {label}
            </label>

            <div className="flex items-start gap-3">
                <button
                    type="button"
                    disabled={disabled}
                    onClick={() => inputRef.current?.click()}
                    className="relative grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-xl border border-dashed border-line-strong bg-cream/70 text-ink-faint transition hover:border-honey-deep hover:bg-honey-soft/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {shownUrl ? (
                        <img src={shownUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <rect x="3.2" y="4.6" width="17.6" height="14.8" rx="2.6" />
                            <circle cx="8.7" cy="10" r="1.6" />
                            <path d="m4 17.6 4.7-4.3a2 2 0 0 1 2.7 0l3.1 2.9" />
                        </svg>
                    )}
                </button>

                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            disabled={disabled}
                            onClick={() => inputRef.current?.click()}
                            className="h-9 rounded-lg border border-line-strong bg-white px-3 text-[12.5px] font-bold text-ink transition hover:bg-blush-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry disabled:opacity-60"
                        >
                            {shownUrl ? 'Replace' : 'Choose image'}
                        </button>

                        {value ? (
                            <button
                                type="button"
                                disabled={disabled}
                                onClick={() => {
                                    if (inputRef.current) inputRef.current.value = '';
                                    acceptFile(null);
                                }}
                                className="h-9 rounded-lg px-2.5 text-[12.5px] font-bold text-berry transition hover:bg-blush-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry disabled:opacity-60"
                            >
                                Remove
                            </button>
                        ) : null}
                    </div>

                    <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink-faint">{hint}</p>

                    {error ? (
                        <p className="mt-1 text-[12px] font-semibold text-danger" role="alert">
                            {error}
                        </p>
                    ) : null}
                </div>
            </div>

            <input
                ref={inputRef}
                id={id}
                type="file"
                accept={ACCEPTED_IMAGE_TYPES.join(',')}
                className="sr-only"
                onChange={(event) => acceptFile(event.target.files?.[0] ?? null)}
            />
        </div>
    );
}
