import { NextRequest, NextResponse } from 'next/server';
import { isRequestAuthorized } from '@/lib/admin-auth';

export async function POST(req: NextRequest) {
  if (!isRequestAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as { text?: string };
  const text = (body.text || '').trim();
  if (!text) {
    return NextResponse.json({ translatedText: '' });
  }

  // Limit chunk size to avoid abusing upstream free translation endpoint
  const clipped = text.slice(0, 600);

  // 1) Try MyMemory free translation API (no API key required)
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(clipped)}&langpair=en|hi`;
    const res = await fetch(url, {
      method: 'GET',
      signal: AbortSignal.timeout(6000),
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const data = (await res.json()) as {
        responseData?: { translatedText?: string };
        responseStatus?: number;
      };
      const translated = data?.responseData?.translatedText?.trim();
      if (translated && data.responseStatus === 200) {
        return NextResponse.json({ translatedText: translated, provider: 'mymemory' });
      }
    }
  } catch {
    // Fall through to backup endpoint
  }

  // 2) Backup: Google Translate public gtx endpoint
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=hi&dt=t&q=${encodeURIComponent(clipped)}`;
    const res = await fetch(url, {
      method: 'GET',
      signal: AbortSignal.timeout(6000),
    });
    if (res.ok) {
      const data = (await res.json()) as unknown[];
      const segments = Array.isArray(data?.[0]) ? (data[0] as unknown[][]) : [];
      const translated = segments
        .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
        .join('')
        .trim();
      if (translated) {
        return NextResponse.json({ translatedText: translated, provider: 'google' });
      }
    }
  } catch {
    // Fall through to clean error response
  }

  return NextResponse.json(
    { error: 'Auto-translation is currently unavailable. Please enter Hindi text manually.' },
    { status: 502 }
  );
}
