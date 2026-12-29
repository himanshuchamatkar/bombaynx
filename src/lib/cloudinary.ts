import crypto from 'crypto';
import { isSupabaseConfigured, supabaseAdmin } from './supabase';
import { readLocalDb } from './local-store';

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

/**
 * Extracts Cloudinary { publicId, resourceType } from a res.cloudinary.com URL.
 * Returns null for local (/images/..., /uploads/...) or third-party URLs.
 */
export function parseCloudinaryUrl(
  url?: string | null
): { publicId: string; resourceType: 'image' | 'video' } | null {
  if (!url || !url.includes('res.cloudinary.com')) return null;
  const match = url.match(
    /res\.cloudinary\.com\/[^/]+\/(image|video)\/upload\/(?:v\d+\/)?(.+)\.[a-z0-9]+(?:\?.*)?$/i
  );
  if (!match) return null;
  return {
    resourceType: match[1].toLowerCase() === 'video' ? 'video' : 'image',
    publicId: decodeURIComponent(match[2]),
  };
}

export async function uploadToCloudinary(
  buffer: Buffer,
  filename: string,
  mimeType: string,
  resourceType: 'image' | 'video'
): Promise<{ secure_url: string; public_id: string }> {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME!;
  const apiKey = process.env.CLOUDINARY_API_KEY!;
  const apiSecret = process.env.CLOUDINARY_API_SECRET!;
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = 'bombay-nx';

  const toSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash('sha1').update(toSign).digest('hex');

  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(buffer)], { type: mimeType }), filename);
  form.append('api_key', apiKey);
  form.append('timestamp', String(timestamp));
  form.append('folder', folder);
  form.append('signature', signature);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
    { method: 'POST', body: form }
  );
  const data = (await res.json()) as {
    secure_url?: string;
    public_id?: string;
    error?: { message?: string };
  };
  if (!res.ok || !data.secure_url) {
    throw new Error(data.error?.message || `Cloudinary upload failed (${res.status})`);
  }
  return { secure_url: data.secure_url, public_id: data.public_id || '' };
}

/**
 * Checks whether any remaining record in Supabase (or local DB) still uses the given URL.
 * Prevents deleting a shared Cloudinary image still used by another article/gallery/review/setting.
 */
async function isUrlStillReferenced(url: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    try {
      const enc = encodeURIComponent(url);
      const [arts, artsGallery, cats, gal, revs, sets] = await Promise.all([
        supabaseAdmin<{ id: string }[]>(`articles?image_url=eq.${enc}&select=id&limit=1`),
        supabaseAdmin<{ id: string }[]>(
          `articles?gallery_urls=cs.{${encodeURIComponent(`"${url}"`)}}&select=id&limit=1`
        ).catch(() => []),
        supabaseAdmin<{ id: string }[]>(`categories?cover_image_url=eq.${enc}&select=id&limit=1`),
        supabaseAdmin<{ id: string }[]>(`gallery_items?image_url=eq.${enc}&select=id&limit=1`),
        supabaseAdmin<{ id: string }[]>(`reviews?customer_photo_url=eq.${enc}&select=id&limit=1`),
        supabaseAdmin<{ id: number }[]>(
          `shop_settings?or=(hero_media_url.eq.${enc},hero_mobile_media_url.eq.${enc})&select=id&limit=1`
        ),
      ]);
      return Boolean(
        arts?.length ||
          artsGallery?.length ||
          cats?.length ||
          gal?.length ||
          revs?.length ||
          sets?.length
      );
    } catch (err) {
      console.error('Reference check failed; skipping Cloudinary delete to be safe:', err);
      return true;
    }
  }

  const db = readLocalDb();
  return (
    db.articles.some((a) => a.image_url === url || (a.gallery_urls ?? []).includes(url)) ||
    db.categories.some((c) => c.cover_image_url === url) ||
    db.gallery_items.some((g) => g.image_url === url) ||
    db.reviews.some((r) => r.customer_photo_url === url) ||
    db.shop_settings.hero_media_url === url ||
    db.shop_settings.hero_mobile_media_url === url
  );
}

/**
 * Deletes a Cloudinary asset ONLY if:
 * 1) Cloudinary credentials are configured,
 * 2) The URL belongs to Cloudinary (`res.cloudinary.com`), and
 * 3) No other DB record still references that URL.
 */
export async function deleteCloudinaryUrlIfUnused(url?: string | null): Promise<boolean> {
  if (!url || !isCloudinaryConfigured()) return false;
  const parsed = parseCloudinaryUrl(url);
  if (!parsed) return false;

  const stillUsed = await isUrlStillReferenced(url);
  if (stillUsed) return false;

  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME!;
  const apiKey = process.env.CLOUDINARY_API_KEY!;
  const apiSecret = process.env.CLOUDINARY_API_SECRET!;
  const timestamp = Math.floor(Date.now() / 1000);
  const toSign = `public_id=${parsed.publicId}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash('sha1').update(toSign).digest('hex');

  const form = new FormData();
  form.append('public_id', parsed.publicId);
  form.append('api_key', apiKey);
  form.append('timestamp', String(timestamp));
  form.append('signature', signature);

  try {
    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/${parsed.resourceType}/destroy`,
      { method: 'POST', body: form }
    );
    const data = (await res.json()) as { result?: string };
    return res.ok && data.result === 'ok';
  } catch (err) {
    console.error('Cloudinary destroy failed:', err);
    return false;
  }
}
