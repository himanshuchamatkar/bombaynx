/**
 * Extracts a Google Drive file ID from common share links:
 * - https://drive.google.com/file/d/FILE_ID/view?usp=sharing
 * - https://drive.google.com/open?id=FILE_ID
 * - https://drive.google.com/uc?id=FILE_ID&export=download
 */
export function extractGoogleDriveFileId(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const fileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch) return fileMatch[1];

  const idMatch = trimmed.match(/drive\.google\.com\/(?:open|uc)\?[^#]*\bid=([a-zA-Z0-9_-]+)/);
  if (idMatch) return idMatch[1];

  const userContentMatch = trimmed.match(
    /drive\.usercontent\.google\.com\/download\?[^#]*\bid=([a-zA-Z0-9_-]+)/
  );
  if (userContentMatch) return userContentMatch[1];

  return null;
}

export function resolveUgcVideoSources(url: string): {
  streamUrl: string;
  drivePreviewUrl: string | null;
  isGoogleDrive: boolean;
} {
  const driveId = extractGoogleDriveFileId(url);
  if (driveId) {
    return {
      streamUrl: `/api/ugc/stream/${driveId}`,
      drivePreviewUrl: `https://drive.google.com/file/d/${driveId}/preview`,
      isGoogleDrive: true,
    };
  }
  return {
    streamUrl: url.trim(),
    drivePreviewUrl: null,
    isGoogleDrive: false,
  };
}
