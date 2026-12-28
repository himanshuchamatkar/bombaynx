import type {
  Article,
  Category,
  GalleryItem,
  LocalDatabase,
  Review,
  ShopSettings,
} from './types';
import { isSupabaseConfigured, supabaseRest } from './supabase';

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

export const dataService = {
  async getCatalog(): Promise<LocalDatabase> {
    if (isSupabaseConfigured()) {
      const [categories, articles, gallery_items, reviews, settingsArr] =
        await Promise.all([
          supabaseRest<Category[]>('categories?order=sort_order.asc'),
          supabaseRest<Article[]>('articles?order=created_at.desc'),
          supabaseRest<GalleryItem[]>('gallery_items?order=created_at.desc'),
          supabaseRest<Review[]>('reviews?order=created_at.desc'),
          supabaseRest<ShopSettings[]>('shop_settings?id=eq.1'),
        ]);
      return {
        categories,
        articles,
        gallery_items,
        reviews,
        shop_settings: settingsArr[0],
      };
    }
    return apiJson<LocalDatabase>('/api/catalog');
  },

  // Categories
  async createCategory(payload: Omit<Category, 'id'>): Promise<Category> {
    if (isSupabaseConfigured()) {
      const [row] = await supabaseRest<Category[]>('categories', {
        method: 'POST',
        body: JSON.stringify(payload),
        accessToken: getStoredToken(),
      });
      return row;
    }
    return apiJson<Category>('/api/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateCategory(id: string, payload: Partial<Category>): Promise<Category> {
    if (isSupabaseConfigured()) {
      const [row] = await supabaseRest<Category[]>(`categories?id=eq.${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
        accessToken: getStoredToken(),
      });
      return row;
    }
    return apiJson<Category>(`/api/categories/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async deleteCategory(id: string): Promise<void> {
    if (isSupabaseConfigured()) {
      await supabaseRest<void>(`categories?id=eq.${id}`, {
        method: 'DELETE',
        accessToken: getStoredToken(),
      });
      return;
    }
    await apiJson<void>(`/api/categories/${id}`, { method: 'DELETE' });
  },

  // Articles
  async createArticle(payload: Omit<Article, 'id'>): Promise<Article> {
    if (isSupabaseConfigured()) {
      const [row] = await supabaseRest<Article[]>('articles', {
        method: 'POST',
        body: JSON.stringify(payload),
        accessToken: getStoredToken(),
      });
      return row;
    }
    return apiJson<Article>('/api/articles', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateArticle(id: string, payload: Partial<Article>): Promise<Article> {
    if (isSupabaseConfigured()) {
      const [row] = await supabaseRest<Article[]>(`articles?id=eq.${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ ...payload, updated_at: new Date().toISOString() }),
        accessToken: getStoredToken(),
      });
      return row;
    }
    return apiJson<Article>(`/api/articles/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async deleteArticle(id: string): Promise<void> {
    if (isSupabaseConfigured()) {
      await supabaseRest<void>(`articles?id=eq.${id}`, {
        method: 'DELETE',
        accessToken: getStoredToken(),
      });
      return;
    }
    await apiJson<void>(`/api/articles/${id}`, { method: 'DELETE' });
  },

  // Gallery
  async createGalleryItem(payload: Omit<GalleryItem, 'id'>): Promise<GalleryItem> {
    if (isSupabaseConfigured()) {
      const [row] = await supabaseRest<GalleryItem[]>('gallery_items', {
        method: 'POST',
        body: JSON.stringify(payload),
        accessToken: getStoredToken(),
      });
      return row;
    }
    return apiJson<GalleryItem>('/api/gallery', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async deleteGalleryItem(id: string): Promise<void> {
    if (isSupabaseConfigured()) {
      await supabaseRest<void>(`gallery_items?id=eq.${id}`, {
        method: 'DELETE',
        accessToken: getStoredToken(),
      });
      return;
    }
    await apiJson<void>(`/api/gallery/${id}`, { method: 'DELETE' });
  },

  // Reviews
  async createReview(payload: Omit<Review, 'id'>): Promise<Review> {
    if (isSupabaseConfigured()) {
      const [row] = await supabaseRest<Review[]>('reviews', {
        method: 'POST',
        body: JSON.stringify(payload),
        accessToken: getStoredToken(),
      });
      return row;
    }
    return apiJson<Review>('/api/reviews', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateReview(id: string, payload: Partial<Review>): Promise<Review> {
    if (isSupabaseConfigured()) {
      const [row] = await supabaseRest<Review[]>(`reviews?id=eq.${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
        accessToken: getStoredToken(),
      });
      return row;
    }
    return apiJson<Review>(`/api/reviews/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async deleteReview(id: string): Promise<void> {
    if (isSupabaseConfigured()) {
      await supabaseRest<void>(`reviews?id=eq.${id}`, {
        method: 'DELETE',
        accessToken: getStoredToken(),
      });
      return;
    }
    await apiJson<void>(`/api/reviews/${id}`, { method: 'DELETE' });
  },

  // Settings
  async updateSettings(payload: Partial<ShopSettings>): Promise<ShopSettings> {
    if (isSupabaseConfigured()) {
      const [row] = await supabaseRest<ShopSettings[]>('shop_settings?id=eq.1', {
        method: 'PATCH',
        body: JSON.stringify({ ...payload, updated_at: new Date().toISOString() }),
        accessToken: getStoredToken(),
      });
      return row;
    }
    return apiJson<ShopSettings>('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  // Upload image helper (auto-converts images to WebP via /api/upload)
  async uploadImage(
    file: File,
    purpose: 'catalog' | 'hero' = 'catalog'
  ): Promise<string> {
    const result = await this.uploadMedia(file, purpose);
    return result.url;
  },

  async uploadMedia(
    file: File,
    purpose: 'catalog' | 'hero' = 'catalog'
  ): Promise<{ url: string; format: string; originalBytes: number; savedBytes: number }> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('purpose', purpose);
    const token = getStoredToken();
    const res = await fetch('/api/upload', {
      method: 'POST',
      headers: token ? { 'x-admin-token': token } : undefined,
      body: formData,
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error || 'Upload failed');
    }
    return (await res.json()) as {
      url: string;
      format: string;
      originalBytes: number;
      savedBytes: number;
    };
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
