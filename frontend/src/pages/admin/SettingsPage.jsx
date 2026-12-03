import { useCallback, useEffect, useState } from 'react';

import { settingsApi } from '../../services/api';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import StatusToast from '../../components/common/StatusToast';
import {
    ErrorBanner,
    PageHeader,
    StatusPill,
} from '../../components/common/PageState';

function formatDateTime(value) {
    if (!value) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return date.toLocaleString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });
}

export default function SettingsPage() {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [savedShowPrices, setSavedShowPrices] = useState(false);
    const [draftShowPrices, setDraftShowPrices] = useState(false);
    const [updatedAt, setUpdatedAt] = useState(null);

    const [saving, setSaving] = useState(false);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [toast, setToast] = useState(null);

    const loadSettings = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await settingsApi.getAdmin();
            const settings = response?.data ?? response;

            const value = settings?.show_prices === true;

            setSavedShowPrices(value);
            setDraftShowPrices(value);
            setUpdatedAt(settings?.updated_at ?? null);
        } catch (err) {
            setError(err?.message || 'We could not load your website settings.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadSettings();
    }, [loadSettings]);

    const isDirty = draftShowPrices !== savedShowPrices;
    const lastUpdated = formatDateTime(updatedAt);

    function toggleDraft() {
        if (saving) return;
        setDraftShowPrices((current) => !current);
    }

    function resetDraft() {
        if (saving) return;
        setDraftShowPrices(savedShowPrices);
    }

    function requestSave() {
        if (saving || !isDirty) return;
        setConfirmOpen(true);
    }

    async function saveSettings() {
        if (saving || draftShowPrices === savedShowPrices) return;

        setSaving(true);

        try {
            const response = await settingsApi.update({ show_prices: draftShowPrices });
            const settings = response?.data ?? response;

            const value =
                typeof settings?.show_prices === 'boolean'
                    ? settings.show_prices
                    : draftShowPrices;

            setSavedShowPrices(value);
            setDraftShowPrices(value);
            setUpdatedAt(settings?.updated_at ?? new Date().toISOString());

            setConfirmOpen(false);
            setToast({
                type: 'success',
                message: value
                    ? 'Product prices are now visible on the website.'
                    : 'Product prices are now hidden from the website.',
            });
        } catch (err) {
            // Roll the draft back to the last state the backend confirmed.
            setDraftShowPrices(savedShowPrices);
            setConfirmOpen(false);
            setToast({
                type: 'error',
                message: err?.message || 'Could not save your changes. Please try again.',
            });
        } finally {
            setSaving(false);
        }
    }

    return (
        <div>
            <PageHeader
                eyebrow="Website"
                title="Settings"
                description="Manage website-wide display preferences for Frosty Pearls."
            />

            {loading ? (
                <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
                    <div className="h-3 w-1/3 animate-pulse rounded bg-line" />
                    <div className="mt-3 h-2.5 w-2/3 animate-pulse rounded bg-line/70" />
                    <div className="mt-2 h-2.5 w-1/2 animate-pulse rounded bg-line/70" />
                    <div className="mt-5 h-11 w-full animate-pulse rounded-xl bg-line/70" />
                </div>
            ) : error ? (
                <ErrorBanner message={error} onRetry={loadSettings} />
            ) : (
                <section aria-labelledby="show-prices-title">
                    <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                                <h2
                                    id="show-prices-title"
                                    className="text-[15px] font-bold text-ink"
                                >
                                    Show Product Prices
                                </h2>
                                <p className="mt-1 text-[12.5px] leading-relaxed text-ink-soft">
                                    Control whether prices are visible across the public menu and
                                    product pages.
                                </p>
                            </div>

                            <StatusPill tone={savedShowPrices ? 'success' : 'neutral'}>
                                {savedShowPrices ? 'Visible on website' : 'Hidden on website'}
                            </StatusPill>
                        </div>

                        <p className="mt-3 rounded-xl bg-cream/70 px-3.5 py-3 text-[12.5px] leading-relaxed text-ink-soft">
                            {savedShowPrices
                                ? 'Prices currently appear next to every product on the website. Turning this off hides them from visitors only — every saved price stays exactly as it is in your database.'
                                : 'Prices are currently hidden from visitors. Turning this on shows every saved price on the menu and product pages again — no prices were removed while this was off.'}
                        </p>

                        <div className="mt-4">
                            <span className="mb-1.5 block text-[12.5px] font-bold text-ink">
                                Status
                            </span>

                            <button
                                type="button"
                                role="switch"
                                aria-checked={draftShowPrices}
                                aria-label="Show product prices on the website"
                                onClick={toggleDraft}
                                disabled={saving}
                                className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-line-strong bg-white px-3.5 py-2.5 text-left transition hover:bg-blush-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                <span className="text-[13px] font-bold text-ink">
                                    {draftShowPrices ? 'Enabled' : 'Disabled'}
                                </span>

                                <span
                                    aria-hidden="true"
                                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${draftShowPrices ? 'bg-honey-deep' : 'bg-line-strong'
                                        }`}
                                >
                                    <span
                                        className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${draftShowPrices ? 'translate-x-6' : 'translate-x-1'
                                            }`}
                                    />
                                </span>
                            </button>
                        </div>

                        {isDirty ? (
                            <p className="mt-2.5 text-[12px] font-semibold text-amber-800">
                                You have unsaved changes.
                            </p>
                        ) : null}

                        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                            {isDirty ? (
                                <button
                                    type="button"
                                    onClick={resetDraft}
                                    disabled={saving}
                                    className="h-11 rounded-xl border border-line-strong bg-white px-4 text-[13px] font-bold text-ink transition hover:bg-blush-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    Reset
                                </button>
                            ) : null}

                            <button
                                type="button"
                                onClick={requestSave}
                                disabled={!isDirty || saving}
                                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-honey px-4 text-[13px] font-extrabold text-ink shadow-[0_2px_0_var(--color-honey-deep)] transition hover:brightness-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none"
                            >
                                {saving ? (
                                    <span
                                        aria-hidden="true"
                                        className="h-4 w-4 animate-spin rounded-full border-2 border-ink/25 border-t-ink"
                                    />
                                ) : null}
                                {saving ? 'Saving…' : 'Save changes'}
                            </button>
                        </div>

                        <p className="mt-4 border-t border-line pt-3 text-[11.5px] text-ink-faint">
                            {lastUpdated
                                ? `Last updated: ${lastUpdated}`
                                : 'This setting has not been saved yet.'}
                        </p>
                    </div>
                </section>
            )}

            <ConfirmDialog
                open={confirmOpen}
                title={draftShowPrices ? 'Show prices on the website?' : 'Hide prices on the website?'}
                message={
                    draftShowPrices
                        ? 'Every saved price will become visible on the public menu and product pages. Do you want to continue?'
                        : 'Prices will be hidden from visitors on the public menu and product pages. Nothing is deleted — all saved prices stay in the database. Do you want to continue?'
                }
                confirmLabel={draftShowPrices ? 'Show prices' : 'Hide prices'}
                tone="default"
                isSubmitting={saving}
                onCancel={() => setConfirmOpen(false)}
                onConfirm={saveSettings}
            />

            <StatusToast toast={toast} onDismiss={() => setToast(null)} />
        </div>
    );
}
