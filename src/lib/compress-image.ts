/**
 * Compresses large camera/phone images in the browser to WebP before sending
 * to /api/upload so uploads stay well under Vercel's 4.5 MB serverless body limit
 * and finish fast even on 4G mobile connections.
 */
export async function compressImageInBrowser(
  file: File,
  purpose: 'catalog' | 'hero' = 'catalog'
): Promise<{ file: File; originalBytes: number }> {
  const originalBytes = file.size;

  // Videos or already-tiny images skip client re-encoding
  if (!file.type.startsWith('image/') && !/\.(jpe?g|png|webp|avif)$/i.test(file.name)) {
    return { file, originalBytes };
  }
  if (file.type === 'image/gif') {
    return { file, originalBytes };
  }

  const maxDim = purpose === 'hero' ? 1800 : 1200;

  try {
    const imgUrl = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image'));
      el.src = imgUrl;
    });
    URL.revokeObjectURL(imgUrl);

    let { naturalWidth: w, naturalHeight: h } = img;
    if (!w || !h) return { file, originalBytes };

    if (w > maxDim || h > maxDim) {
      const ratio = Math.min(maxDim / w, maxDim / h);
      w = Math.round(w * ratio);
      h = Math.round(h * ratio);
    }

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return { file, originalBytes };

    ctx.drawImage(img, 0, 0, w, h);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', purpose === 'hero' ? 0.85 : 0.82)
    );
    if (!blob) return { file, originalBytes };

    // Only keep compressed version if it actually helped or file was large (> 3MB)
    if (blob.size >= file.size && file.size < 3 * 1024 * 1024) {
      return { file, originalBytes };
    }

    const cleanName = file.name.replace(/\.[^.]+$/, '') || 'photo';
    return {
      file: new File([blob], `${cleanName}.webp`, { type: 'image/webp' }),
      originalBytes,
    };
  } catch {
    // Graceful fallback: send original file so server `sharp` can try converting
    return { file, originalBytes };
  }
}
