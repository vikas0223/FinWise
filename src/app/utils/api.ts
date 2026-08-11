import { projectId } from '../../../utils/supabase/info';
import { supabase } from '../context/AuthContext';

const BASE = `https://${projectId}.supabase.co/functions/v1/make-server-6fbd7e3b`;

const RETRY_DELAYS = [600, 1400]; // ms between retry attempts

async function getToken(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const session = data.session;
  if (!session) return '';

  // If the access token is expired or about to expire, proactively refresh
  const now = Math.floor(Date.now() / 1000);
  if (session.expires_at && session.expires_at < now + 30) {
    const { data: refreshed } = await supabase.auth.refreshSession();
    return refreshed.session?.access_token ?? session.access_token;
  }

  return session.access_token;
}

async function apiFetch(path: string, options: RequestInit = {}, attempt = 0): Promise<any> {
  const token = await getToken();
  try {
    const res = await fetch(`${BASE}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(options.headers ?? {}),
      },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      // On 401, try once to refresh the session then retry
      if (res.status === 401 && attempt === 0) {
        await supabase.auth.refreshSession();
        return apiFetch(path, options, 1);
      }
      throw new Error(json.error ?? `HTTP ${res.status}`);
    }
    return json;
  } catch (err) {
    // Retry on network-level failures (TypeError: Failed to fetch / CORS / offline)
    if (err instanceof TypeError && attempt < RETRY_DELAYS.length) {
      await new Promise(r => setTimeout(r, RETRY_DELAYS[attempt]));
      return apiFetch(path, options, attempt + 1);
    }
    throw err;
  }
}

export const api = {
  get:    (path: string)              => apiFetch(path),
  post:   (path: string, body: any)   => apiFetch(path, { method: 'POST',   body: JSON.stringify(body) }),
  put:    (path: string, body: any)   => apiFetch(path, { method: 'PUT',    body: JSON.stringify(body) }),
  delete: (path: string)              => apiFetch(path, { method: 'DELETE' }),
};
