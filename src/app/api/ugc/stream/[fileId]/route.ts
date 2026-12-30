import { NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Proxies public ("Anyone with the link") Google Drive video files with HTTP Range support
 * so native HTML5 <video autoPlay muted loop playsInline> works with a real Unmute toggle.
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ fileId: string }> }
) {
  const { fileId } = await context.params;
  if (!fileId || !/^[a-zA-Z0-9_-]+$/.test(fileId)) {
    return new Response('Invalid file ID', { status: 400 });
  }

  const targetUrl = `https://drive.usercontent.google.com/download?id=${encodeURIComponent(
    fileId
  )}&export=download&confirm=t`;

  const range = req.headers.get('range');
  const upstreamHeaders: Record<string, string> = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  };
  if (range) upstreamHeaders.Range = range;

  const upstream = await fetch(targetUrl, {
    headers: upstreamHeaders,
    redirect: 'follow',
    cache: 'no-store',
  });

  const contentType = upstream.headers.get('content-type') || 'video/mp4';
  if (!upstream.ok || contentType.includes('text/html')) {
    return new Response('Google Drive video is not publicly streamable', {
      status: 502,
    });
  }

  const responseHeaders = new Headers();
  responseHeaders.set(
    'Content-Type',
    contentType.startsWith('video/') ? contentType : 'video/mp4'
  );
  responseHeaders.set('Accept-Ranges', 'bytes');
  responseHeaders.set('Cache-Control', 'public, max-age=3600');

  const contentLength = upstream.headers.get('content-length');
  if (contentLength) responseHeaders.set('Content-Length', contentLength);
  const contentRange = upstream.headers.get('content-range');
  if (contentRange) responseHeaders.set('Content-Range', contentRange);

  return new Response(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}
