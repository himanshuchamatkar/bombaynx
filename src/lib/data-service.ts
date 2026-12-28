import { compressImageInBrowser } from './compress-image';
import type {
  Article,
  Category,
  GalleryItem,
  LocalDatabase,
  Review,
  ShopSettings,
} from './types';

export const DATA_MODE: 'local' | 'supabase' =
  process.env.NEXT_PUBLIC_DATA_MODE === 'supabase' ? 'supabase' : 'local';

function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem('bombay_nx_admin_token');
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) headers['x-admin-token'] = token;

  const res = await fetch(url, {
    ...init,
    headers: { ...headers, ...(init?.headers ?? {}) },
    cache: 'no-store',
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed (${res.status})`);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/**
 * All client operations go through Next.js API routes, which seamlessly persist
 * to either local JSON (`local` mode) or Supabase via server-side service role (`supabase` mode).
 */
export const dataService = {
  getCatalog: () => apiJson<LocalDatabase>('/api/catalog'),

  // Categories
  createCategory: (payload: Omit<Category, 'id'>) =>
    apiJson<Category>('/api/categories', { method: 'POST', body: JSON.stringify(payload) }),
  updateCategory: (id: string, payload: Partial<Category>) =>
    apiJson<Category>(`/api/categories/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteCategory: (id: string) =>
    apiJson<void>(`/api/categories/${id}`, { method: 'DELETE' }),

  // Articles
  createArticle: (payload: Omit<Article, 'id'>) =>
    apiJson<Article>('/api/articles', { method: 'POST', body: JSON.stringify(payload) }),
  updateArticle: (id: string, payload: Partial<Article>) =>
    apiJson<Article>(`/api/articles/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteArticle: (id: string) =>
    apiJson<void>(`/api/articles/${id}`, { method: 'DELETE' }),

  // Gallery
  createGalleryItem: (payload: Omit<GalleryItem, 'id'>) =>
    apiJson<GalleryItem>('/api/gallery', { method: 'POST', body: JSON.stringify(payload) }),
  deleteGalleryItem: (id: string) =>
    apiJson<void>(`/api/gallery/${id}`, { method: 'DELETE' }),

  // Reviews
  createReview: (payload: Omit<Review, 'id'>) =>
    apiJson<Review>('/api/reviews', { method: 'POST', body: JSON.stringify(payload) }),
  updateReview: (id: string, payload: Partial<Review>) =>
    apiJson<Review>(`/api/reviews/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteReview: (id: string) =>
    apiJson<void>(`/api/reviews/${id}`, { method: 'DELETE' }),

  // Settings
  updateSettings: (payload: Partial<ShopSettings>) =>
    apiJson<ShopSettings>('/api/settings', { method: 'PATCH', body: JSON.stringify(payload) }),

  // Upload media (auto-converts images to WebP; uploads to Cloudinary when configured)
  async uploadImage(file: File, purpose: 'catalog' | 'hero' = 'catalog'): Promise<string> {
    const result = await this.uploadMedia(file, purpose);
    return result.url;
  },

  async uploadMedia(
    file: File,
    purpose: 'catalog' | 'hero' = 'catalog'
  ): Promise<{
    url: string;
    format: string;
    storage?: string;
    originalBytes: number;
    savedBytes: number;
  }> {
    const { file: uploadFile, originalBytes } = await compressImageInBrowser(file, purpose);

    // Friendly guard against Vercel's 4.5 MB serverless request body cap (for huge videos)
    if (uploadFile.size > 4.2 * 1024 * 1024) {
      throw new Error(
        'File is over 4 MB after compression. Please compress the video under 4 MB or paste a direct video URL.'
      );
    }

    const formData = new FormData();
    formData.append('file', uploadFile);
    formData.append('purpose', purpose);
    const token = getStoredToken();
    const res = await fetch('/api/upload', {
      method: 'POST',
      headers: token ? { 'x-admin-token': token } : undefined,
      body: formData,
    });
    if (!res.ok) {
      if (res.status === 413) {
        throw new Error('File is too large for server upload (max 4 MB).');
      }
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error || `Upload failed (${res.status})`);
    }
    const data = (await res.json()) as {
      url: string;
      format: string;
      storage?: string;
      originalBytes: number;
      savedBytes: number;
    };
    return { ...data, originalBytes };
  },

  // English -> Hindi auto-translation helper
  async translateToHindi(text: string): Promise<string> {
    const trimmed = text.trim();
    if (!trimmed) return '';
    const data = await apiJson<{ translatedText: string }>('/api/translate', {
      method: 'POST',
      body: JSON.stringify({ text: trimmed }),
    });
    return data.translatedText || '';
  },
};
