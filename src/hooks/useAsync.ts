import { useCallback, useEffect, useState } from 'react';

type AsyncState<T> = {
  status: 'loading' | 'success' | 'error';
  data?: T;
  error?: unknown;
  /** Which `key` the data belongs to. */
  dataKey?: string;
};

/**
 * Runs `load` whenever `key` changes, and on reload().
 *
 * - Responses that arrive after `key` has changed are ignored, so tapping quickly
 *   between days can never show one day's slots under another day's heading.
 * - On reload() the current data stays on screen (pull-to-refresh doesn't blank
 *   the list). When `key` changes, old data is dropped immediately.
 */
export function useAsync<T>(load: () => Promise<T>, key: string) {
  const [state, setState] = useState<AsyncState<T>>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setState(previous => ({ ...previous, status: 'loading', error: undefined }));

    load().then(
      data => current && setState({ status: 'success', data, dataKey: key }),
      error => current && setState(previous => ({ ...previous, status: 'error', error })),
    );

    return () => {
      current = false;
    };
    // `load` is recreated every render; `key` is what decides when to fetch again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

  const reload = useCallback(() => setAttempt(n => n + 1), []);

  const data = state.dataKey === key ? state.data : undefined;
  return { status: state.status, data, error: state.error, reload };
}
