// Lightweight Supabase PostgREST & Auth helper.
// Activates automatically when NEXT_PUBLIC_DATA_MODE=supabase and env keys are set.

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

export function isSupabaseConfigured(): boolean {
  return (
    process.env.NEXT_PUBLIC_DATA_MODE === 'supabase' &&
    Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)
  );
}

export function getSupabaseHeaders(accessToken?: string | null): HeadersInit {
  const headers: Record<string, string> = {
    apikey: SUPABASE_ANON_KEY,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
  };
  headers.Authorization = `Bearer ${accessToken || SUPABASE_ANON_KEY}`;
  return headers;
}

export async function supabaseRest<T>(
  tablePath: string,
  options?: RequestInit & { accessToken?: string | null }
): Promise<T> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error('Supabase environment variables are not configured.');
  }
  const { accessToken, headers, ...rest } = options ?? {};
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${tablePath}`, {
    ...rest,
    headers: {
      ...getSupabaseHeaders(accessToken),
      ...(headers ?? {}),
    },
    cache: 'no-store',
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase REST error (${res.status}): ${text}`);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export async function supabaseSignIn(email: string, password: string) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error_description || err.msg || 'Invalid credentials');
  }
  return res.json();
}
