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

  const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
  fs.mkdirSync(uploadsDir, { recursive: true });
  const inputBuffer = Buffer.from(await file.arrayBuffer());
  const baseName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;

  // Convert all uploaded images to compressed WebP while preserving exact aspect ratio & orientation
  if (IMAGE_MIME_TYPES.has(file.type)) {
    try {
      const maxWidth = purpose === 'hero' ? 1800 : 1200;
      const webpBuffer = await sharp(inputBuffer, { animated: false })
        .rotate() // respect phone EXIF orientation
        .resize({
          width: maxWidth,
          withoutEnlargement: true,
          fit: 'inside',
        })
        .webp({ quality: purpose === 'hero' ? 84 : 82, effort: 4 })
        .toBuffer();

      const filename = `${baseName}.webp`;
      fs.writeFileSync(path.join(uploadsDir, filename), webpBuffer);

      return NextResponse.json(
        {
          url: `/uploads/${filename}`,
          format: 'webp',
          originalBytes: inputBuffer.length,
          savedBytes: webpBuffer.length,
        },
        { status: 201 }
      );
    } catch (err) {
      console.error('WebP conversion failed:', err);
      return NextResponse.json(
        { error: 'Could not process image file. Please try another JPG, PNG, or WebP.' },
        { status: 400 }
      );
    }
  }

  // Pass videos through directly (MP4 / WebM)
  const videoExt = VIDEO_EXTENSIONS[file.type];
  if (videoExt) {
    const filename = `${baseName}${videoExt}`;
    fs.writeFileSync(path.join(uploadsDir, filename), inputBuffer);
    return NextResponse.json(
      {
        url: `/uploads/${filename}`,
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
