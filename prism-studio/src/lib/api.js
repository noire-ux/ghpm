import { getSupabase } from './supabase/client';

/**
 * Fetch ke API internal dengan Bearer token Supabase.
 * api('/github/repos', { query: { page: 1 } })
 */
export async function api(path, { method = 'GET', body, query, raw = false } = {}) {
  const { data } = await getSupabase().auth.getSession();
  const token = data?.session?.access_token;

  const clean = query
    ? Object.fromEntries(Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== ''))
    : null;
  const qs = clean && Object.keys(clean).length ? '?' + new URLSearchParams(clean).toString() : '';

  const res = await fetch('/api' + path + qs, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (raw) return res;

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(json.error || `Permintaan gagal (${res.status})`);
    err.status = res.status;
    err.code = json.code;
    throw err;
  }
  return json;
}
