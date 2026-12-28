import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import sharp from 'sharp';
import { isRequestAuthorized } from '@/lib/admin-auth';

const IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
]);

const VIDEO_EXTENSIONS: Record<string, string> = {
  'video/mp4': '.mp4',
  'video/webm': '.webm',
};

const MAX_BYTES = 20 * 1024 * 1024; // 20MB input (compressed down to WebP for images)

function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

async function uploadToCloudinary(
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

  // Cloudinary signature: sorted params joined with '&' + api_secret, SHA-1 hex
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

export async function POST(req: NextRequest) {
  if (!isRequestAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const formData = await req.formData();
  const file = formData.get('file');
  const purpose = String(formData.get('purpose') || 'catalog');

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'File exceeds 20MB limit.' }, { status: 400 });
  }

  const inputBuffer = Buffer.from(await file.arrayBuffer());
  const baseName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;

  // Convert all uploaded images to compressed WebP while preserving aspect ratio & orientation
  if (IMAGE_MIME_TYPES.has(file.type)) {
    let webpBuffer: Buffer;
    try {
      const maxWidth = purpose === 'hero' ? 1800 : 1200;
      webpBuffer = await sharp(inputBuffer, { animated: false })
        .rotate()
        .resize({
          width: maxWidth,
          withoutEnlargement: true,
          fit: 'inside',
        })
        .webp({ quality: purpose === 'hero' ? 84 : 82, effort: 4 })
        .toBuffer();
    } catch (err) {
      console.error('WebP conversion failed:', err);
      return NextResponse.json(
        { error: 'Could not process image file. Please try another JPG, PNG, or WebP.' },
        { status: 400 }
      );
    }

    const filename = `${baseName}.webp`;

    if (isCloudinaryConfigured()) {
      try {
        const uploaded = await uploadToCloudinary(webpBuffer, filename, 'image/webp', 'image');
        return NextResponse.json(
          {
            url: uploaded.secure_url,
            public_id: uploaded.public_id,
            storage: 'cloudinary',
            format: 'webp',
            originalBytes: inputBuffer.length,
            savedBytes: webpBuffer.length,
          },
          { status: 201 }
        );
      } catch (err) {
        console.error('Cloudinary image upload failed:', err);
        return NextResponse.json(
          { error: err instanceof Error ? err.message : 'Cloudinary upload failed' },
          { status: 502 }
        );
      }
    }

    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    fs.mkdirSync(uploadsDir, { recursive: true });
    fs.writeFileSync(path.join(uploadsDir, filename), webpBuffer);

    return NextResponse.json(
      {
        url: `/uploads/${filename}`,
        storage: 'local',
        format: 'webp',
        originalBytes: inputBuffer.length,
        savedBytes: webpBuffer.length,
      },
      { status: 201 }
    );
  }

  // Pass videos through (MP4 / WebM)
  const videoExt = VIDEO_EXTENSIONS[file.type];
  if (videoExt) {
    const filename = `${baseName}${videoExt}`;

    if (isCloudinaryConfigured()) {
      try {
        const uploaded = await uploadToCloudinary(inputBuffer, filename, file.type, 'video');
        return NextResponse.json(
          {
            url: uploaded.secure_url,
            public_id: uploaded.public_id,
            storage: 'cloudinary',
            format: videoExt.replace('.', ''),
            originalBytes: inputBuffer.length,
            savedBytes: inputBuffer.length,
          },
          { status: 201 }
        );
      } catch (err) {
        console.error('Cloudinary video upload failed:', err);
        return NextResponse.json(
          { error: err instanceof Error ? err.message : 'Cloudinary video upload failed' },
          { status: 502 }
        );
      }
    }

    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    fs.mkdirSync(uploadsDir, { recursive: true });
    fs.writeFileSync(path.join(uploadsDir, filename), inputBuffer);
    return NextResponse.json(
      {
        url: `/uploads/${filename}`,
        storage: 'local',
        format: videoExt.replace('.', ''),
        originalBytes: inputBuffer.length,
        savedBytes: inputBuffer.length,
      },
      { status: 201 }
    );
  }

  return NextResponse.json(
    { error: 'Unsupported file type. Upload JPG, PNG, WebP, GIF, MP4, or WebM.' },
    { status: 400 }
  );
}
