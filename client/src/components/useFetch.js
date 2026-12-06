import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';

export function useFetch(path, query, deps = []) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const key = JSON.stringify(query || {});
  const load = useCallback(() => {
    setLoading(true); setError('');
    return api.get(path, query).then(setData).catch((e) => setError(e.message)).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, key, ...deps]);
  useEffect(() => { load(); }, [load]);
  return { data, error, loading, reload: load, setData };
}
