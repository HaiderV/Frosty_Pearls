import { useState, useSyncExternalStore } from 'react';
import {
  apiClient,
  getBackendConnectionStatus,
  subscribeToBackendConnectionStatus,
} from '../../services/apiClient';

export default function BackendConnectionNotice() {
  const status = useSyncExternalStore(
    subscribeToBackendConnectionStatus,
    getBackendConnectionStatus,
    getBackendConnectionStatus
  );
  const [isRetrying, setIsRetrying] = useState(false);
  const [retryError, setRetryError] = useState('');

  if (status !== 'unavailable') return null;

  const retryConnection = async () => {
    setIsRetrying(true);
    setRetryError('');

    try {
      await apiClient.get('/api/health');
    } catch (error) {
      setRetryError(error instanceof Error ? error.message : 'The connection is still unavailable.');
    } finally {
      setIsRetrying(false);
    }
  };

  return (
    <div
      role="alert"
      className="fixed inset-x-3 top-3 z-[100] mx-auto flex max-w-3xl flex-col gap-3 rounded-2xl border border-honey-deep bg-honey-soft p-4 text-ink shadow-xl sm:flex-row sm:items-center sm:justify-between sm:gap-5"
    >
      <div className="min-w-0">
        <p className="font-semibold">We can’t reach the Frosty Pearl’s server right now.</p>
        <p className="mt-1 text-sm text-ink-soft">
          It may be starting up after a quiet period. Please try again shortly.
        </p>
        {retryError && <p className="mt-1 text-sm text-danger">{retryError}</p>}
      </div>
      <button
        type="button"
        onClick={retryConnection}
        disabled={isRetrying}
        className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-frost-deep px-5 text-sm font-semibold text-white transition-colors hover:bg-ink disabled:cursor-wait disabled:opacity-70"
      >
        {isRetrying ? 'Checking…' : 'Retry connection'}
      </button>
    </div>
  );
}
