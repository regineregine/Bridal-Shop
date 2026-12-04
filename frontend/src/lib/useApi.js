import { useCallback, useEffect, useState } from 'react';
import api from './api';

/** GET a resource; refetches when url or params change. Pass url = null to skip. */
export default function useApi(url, params) {
  const key = url ? `${url}?${JSON.stringify(params || {})}` : null;
  const [nonce, setNonce] = useState(0);
  const request = key ? `${key}#${nonce}` : null;
  // forRequest: the request this data or error answers. Data from an earlier request stays visible while the next loads.
  const [state, setState] = useState({ forRequest: null, data: null, error: null });

  useEffect(() => {
    if (!request) return undefined;
    let cancelled = false;
    const base = request.slice(0, request.lastIndexOf('#'));
    const path = base.slice(0, base.indexOf('?'));
    const query = JSON.parse(base.slice(base.indexOf('?') + 1));
    api
      .get(path, { params: query })
      .then((r) => !cancelled && setState({ forRequest: request, data: r.data, error: null }))
      .catch((e) => !cancelled && setState({ forRequest: request, data: null, error: e }));
    return () => {
      cancelled = true;
    };
  }, [request]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  const setData = useCallback((updater) => setState((s) => ({ ...s, data: typeof updater === 'function' ? updater(s.data) : updater })), []);
  const loading = Boolean(request) && state.forRequest !== request;
  return {
    data: request ? state.data : null,
    error: request && !loading ? state.error : null,
    loading,
    reload,
    setData,
  };
}
