// Lightweight Supabase PostgREST helper (public reads + server-side admin writes).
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
  const key = accessToken || SUPABASE_ANON_KEY;
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
  };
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
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/**
 * Server-only helper using SUPABASE_SERVICE_ROLE_KEY.
 * NEVER call from client components.
 */
export async function supabaseAdmin<T>(
  tablePath: string,
  options?: RequestInit
): Promise<T> {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';
  if (!SUPABASE_URL || !serviceKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is not configured on the server.');
  }
  const { headers, ...rest } = options ?? {};
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${tablePath}`, {
    ...rest,
    headers: {
      apikey: serviceKey,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...(headers ?? {}),
    },
    cache: 'no-store',
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase admin error (${res.status}): ${text}`);
  }
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}
