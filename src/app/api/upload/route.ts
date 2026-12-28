import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import sharp from 'sharp';
import { isRequestAuthorized } from '@/lib/admin-auth';
import { isCloudinaryConfigured, uploadToCloudinary } from '@/lib/cloudinary';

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

const MAX_BYTES = 20 * 1024 * 1024;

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
  const isImageByExt = /\.(jpe?g|png|webp|avif|gif)$/i.test(file.name || '');

  if (IMAGE_MIME_TYPES.has(file.type) || (!file.type && isImageByExt)) {
    let webpBuffer: Buffer;
    try {
      const maxWidth = purpose === 'hero' ? 1800 : 1200;
      webpBuffer = await sharp(inputBuffer, { animated: false })
        .rotate()
        .resize({ width: maxWidth, withoutEnlargement: true, fit: 'inside' })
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
