'use client';

import React, { useEffect, useMemo, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard,
  FolderKanban,
  Shirt,
  Image as ImageIcon,
  MessageSquareQuote,
  Settings,
  Plus,
  Minus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  LogOut,
  Search,
  Upload,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Star,
  Lock,
  Users,
  Video,
} from 'lucide-react';
import type {
  Article,
  Category,
  CustomerInquiry,
  GalleryItemType,
  LocalDatabase,
  ShopSettings,
  UgcVideo,
} from '@/lib/types';
import { DATA_MODE, dataService } from '@/lib/data-service';
import { LogoMark } from '@/components/LogoMark';
import { ArticleModal, CategoryModal } from './AdminModals';
import { formatBytes, TranslateButton, useAutoTranslate } from './HindiTranslateButton';
import { SalesAnalytics } from './SalesAnalytics';

type Tab = 'overview' | 'articles' | 'categories' | 'customers' | 'ugc' | 'gallery' | 'reviews' | 'settings';

export function AdminClient() {
  const [authChecked, setAuthChecked] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [db, setDb] = useState<LocalDatabase | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Article filters & modal
  const [articleSearch, setArticleSearch] = useState('');
  const [articleCatFilter, setArticleCatFilter] = useState('all');
  const [editingArticle, setEditingArticle] = useState<Article | null | 'new'>(null);

  // Category modal
  const [editingCategory, setEditingCategory] = useState<Category | null | 'new'>(null);

  // Gallery form
  const [galUrl, setGalUrl] = useState('');
  const [galCapEn, setGalCapEn] = useState('');
  const [galCapHi, setGalCapHi] = useState('');
  const [galCapHiEdited, setGalCapHiEdited] = useState(false);
  const [galType, setGalType] = useState<GalleryItemType>('store');
  const [galUploading, setGalUploading] = useState(false);

  // Review form
  const [revName, setRevName] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revCommentEn, setRevCommentEn] = useState('');
  const [revCommentHi, setRevCommentHi] = useState('');
  const [revCommentHiEdited, setRevCommentHiEdited] = useState(false);
  const [revPhotoUrl, setRevPhotoUrl] = useState('');
  const [revPermission, setRevPermission] = useState(false);
  const [revUploading, setRevUploading] = useState(false);

  // Settings draft
  const [settingsDraft, setSettingsDraft] = useState<ShopSettings | null>(null);
  const [heroUploading, setHeroUploading] = useState(false);
  const [heroMobileUploading, setHeroMobileUploading] = useState(false);
  const [annHiEdited, setAnnHiEdited] = useState(true);
  const [addrHiEdited, setAddrHiEdited] = useState(true);
  const [hoursHiEdited, setHoursHiEdited] = useState(true);

  // Admin password change state
  const [activeAdminUser, setActiveAdminUser] = useState('admin');
  const [currentAdminPass, setCurrentAdminPass] = useState('');
  const [newAdminUser, setNewAdminUser] = useState('');
  const [newAdminPass, setNewAdminPass] = useState('');
  const [confirmAdminPass, setConfirmAdminPass] = useState('');
  const [passError, setPassError] = useState('');
  const [passSaving, setPassSaving] = useState(false);

  // Customer inquiries state
  const [inquiries, setInquiries] = useState<CustomerInquiry[]>([]);
  const [inquirySearch, setInquirySearch] = useState('');
  const [inquiryFilter, setInquiryFilter] = useState<'all' | 'new' | 'returning' | 'sold' | 'inquiry'>('all');

  // UGC Videos form state
  const [ugcUrl, setUgcUrl] = useState('');
  const [ugcTitleEn, setUgcTitleEn] = useState('');
  const [ugcTitleHi, setUgcTitleHi] = useState('');
  const [ugcTitleHiEdited, setUgcTitleHiEdited] = useState(false);
  const [ugcArticleId, setUgcArticleId] = useState('');
  const [ugcSaving, setUgcSaving] = useState(false);

  const ugcTranslate = useAutoTranslate({
    sourceText: ugcTitleEn,
    hindiValue: ugcTitleHi,
    setHindiValue: setUgcTitleHi,
    manuallyEdited: ugcTitleHiEdited,
  });

  const galTranslate = useAutoTranslate({
    sourceText: galCapEn,
    hindiValue: galCapHi,
    setHindiValue: setGalCapHi,
    manuallyEdited: galCapHiEdited,
  });

  const revTranslate = useAutoTranslate({
    sourceText: revCommentEn,
    hindiValue: revCommentHi,
    setHindiValue: setRevCommentHi,
    manuallyEdited: revCommentHiEdited,
  });

  const annTranslate = useAutoTranslate({
    sourceText: settingsDraft?.announcement_en ?? '',
    hindiValue: settingsDraft?.announcement_hi ?? '',
    setHindiValue: (val) =>
      setSettingsDraft((prev) => (prev ? { ...prev, announcement_hi: val } : prev)),
    manuallyEdited: annHiEdited,
  });

  const addrTranslate = useAutoTranslate({
    sourceText: settingsDraft?.address_en ?? '',
    hindiValue: settingsDraft?.address_hi ?? '',
    setHindiValue: (val) =>
      setSettingsDraft((prev) => (prev ? { ...prev, address_hi: val } : prev)),
    manuallyEdited: addrHiEdited,
  });

  const hoursTranslate = useAutoTranslate({
    sourceText: settingsDraft?.store_hours_en ?? '',
    hindiValue: settingsDraft?.store_hours_hi ?? '',
    setHindiValue: (val) =>
      setSettingsDraft((prev) => (prev ? { ...prev, store_hours_hi: val } : prev)),
    manuallyEdited: hoursHiEdited,
  });

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  }, []);

  const refreshData = useCallback(async () => {
    setLoading(true);
    try {
      const token = window.localStorage.getItem('bombay_nx_admin_token');
      const [data, inqRes] = await Promise.all([
        dataService.getCatalog(),
        fetch('/api/inquiries', {
          cache: 'no-store',
          headers: token ? { 'x-admin-token': token } : undefined,
        }).catch(() => null),
      ]);
      setDb(data);
      setSettingsDraft(data.shop_settings);
      if (inqRes && inqRes.ok) {
        const rows = (await inqRes.json()) as CustomerInquiry[];
        setInquiries(Array.isArray(rows) ? rows : []);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    async function checkAuth() {
      try {
        const token = window.localStorage.getItem('bombay_nx_admin_token');
        const res = await fetch('/api/auth', {
          cache: 'no-store',
          headers: token ? { 'x-admin-token': token } : undefined,
        });
        const data = (await res.json()) as { authenticated: boolean; username?: string };
        setIsAuthenticated(data.authenticated);
        if (data.username) setActiveAdminUser(data.username);
        if (data.authenticated) refreshData();
      } finally {
        setAuthChecked(true);
      }
    }
    checkAuth();
  }, [refreshData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');
      window.localStorage.setItem('bombay_nx_admin_token', data.token);
      if (data.username) setActiveAdminUser(data.username);
      setIsAuthenticated(true);
      setPassword('');
      refreshData();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Invalid credentials');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    window.localStorage.removeItem('bombay_nx_admin_token');
    await fetch('/api/auth', { method: 'DELETE' });
    setIsAuthenticated(false);
    setDb(null);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError('');
    if (!currentAdminPass) {
      setPassError('Please enter your current password.');
      return;
    }
    if (!newAdminPass && !newAdminUser.trim()) {
      setPassError('Enter a new password or new username.');
      return;
    }
    if (newAdminPass && newAdminPass.length < 6) {
      setPassError('New password must be at least 6 characters.');
      return;
    }
    if (newAdminPass && newAdminPass !== confirmAdminPass) {
      setPassError('New passwords do not match.');
      return;
    }

    setPassSaving(true);
    try {
      const token = window.localStorage.getItem('bombay_nx_admin_token');
      const res = await fetch('/api/auth', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'x-admin-token': token } : {}),
        },
        body: JSON.stringify({
          currentPassword: currentAdminPass,
          newPassword: newAdminPass || undefined,
          newUsername: newAdminUser.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update credentials');
      if (data.token) window.localStorage.setItem('bombay_nx_admin_token', data.token);
      if (data.username) setActiveAdminUser(data.username);
      setCurrentAdminPass('');
      setNewAdminUser('');
      setNewAdminPass('');
      setConfirmAdminPass('');
      showToast('Admin login credentials updated');
    } catch (err) {
      setPassError(err instanceof Error ? err.message : 'Failed to update password');
    } finally {
      setPassSaving(false);
    }
  };

  const updateInlineCostPrice = async (article: Article, rawVal: string) => {
    const trimmed = rawVal.trim();
    const nextCost = trimmed === '' ? null : Math.max(0, Math.round(Number(trimmed)));
    if (trimmed !== '' && !Number.isFinite(Number(trimmed))) return;
    if ((article.cost_price ?? null) === nextCost) return;
    try {
      const updated = await dataService.updateArticle(article.id, { cost_price: nextCost });
      setDb((prev) =>
        prev
          ? {
              ...prev,
              articles: prev.articles.map((a) => (a.id === article.id ? updated : a)),
            }
          : prev
      );
      showToast(
        nextCost === null
          ? `#${article.article_number} cost price cleared`
          : `#${article.article_number} actual price set to ₹${nextCost.toLocaleString('en-IN')}`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update cost price');
    }
  };

  const updateInlinePrice = async (article: Article, rawVal: string) => {
    const trimmed = rawVal.trim();
    const nextPrice = trimmed === '' ? null : Math.max(0, Math.round(Number(trimmed)));
    if (trimmed !== '' && !Number.isFinite(Number(trimmed))) return;
    if ((article.price ?? null) === nextPrice) return;
    try {
      const updated = await dataService.updateArticle(article.id, { price: nextPrice });
      setDb((prev) =>
        prev
          ? {
              ...prev,
              articles: prev.articles.map((a) => (a.id === article.id ? updated : a)),
            }
          : prev
      );
      showToast(
        nextPrice === null
          ? `#${article.article_number} price cleared`
          : `#${article.article_number} price set to ₹${nextPrice.toLocaleString('en-IN')}`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update price');
    }
  };

  // Stock quick +/- updater
  const adjustStock = async (article: Article, delta: number) => {
    const nextQty = Math.max(0, article.quantity + delta);
    try {
      const updated = await dataService.updateArticle(article.id, { quantity: nextQty });
      setDb((prev) =>
        prev
          ? {
              ...prev,
              articles: prev.articles.map((a) => (a.id === article.id ? updated : a)),
            }
          : prev
      );
      showToast(`#${article.article_number} stock updated to ${nextQty}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update stock');
    }
  };

  const handleSaveArticle = async (payload: Omit<Article, 'id'>, existingId?: string) => {
    if (existingId) {
      const updated = await dataService.updateArticle(existingId, payload);
      setDb((prev) =>
        prev
          ? { ...prev, articles: prev.articles.map((a) => (a.id === existingId ? updated : a)) }
          : prev
      );
      showToast(`Updated article #${updated.article_number}`);
    } else {
      const created = await dataService.createArticle(payload);
      setDb((prev) => (prev ? { ...prev, articles: [created, ...prev.articles] } : prev));
      showToast(`Added article #${created.article_number}`);
    }
  };

  const handleDeleteArticle = async (article: Article) => {
    if (!window.confirm(`Delete article #${article.article_number} (${article.title_en})?`)) return;
    await dataService.deleteArticle(article.id);
    setDb((prev) =>
      prev ? { ...prev, articles: prev.articles.filter((a) => a.id !== article.id) } : prev
    );
    showToast(`Deleted #${article.article_number}`);
  };

  const handleSaveCategory = async (payload: Omit<Category, 'id'>, existingId?: string) => {
    if (existingId) {
      const updated = await dataService.updateCategory(existingId, payload);
      setDb((prev) =>
        prev
          ? {
              ...prev,
              categories: prev.categories
                .map((c) => (c.id === existingId ? updated : c))
                .sort((a, b) => a.sort_order - b.sort_order),
            }
          : prev
      );
      showToast(`Updated category "${updated.name_en}"`);
    } else {
      const created = await dataService.createCategory(payload);
      setDb((prev) =>
        prev
          ? {
              ...prev,
              categories: [...prev.categories, created].sort((a, b) => a.sort_order - b.sort_order),
            }
          : prev
      );
      showToast(`Added category "${created.name_en}"`);
    }
  };

  const toggleCategoryVisibility = async (cat: Category) => {
    const updated = await dataService.updateCategory(cat.id, { is_visible: !cat.is_visible });
    setDb((prev) =>
      prev
        ? { ...prev, categories: prev.categories.map((c) => (c.id === cat.id ? updated : c)) }
        : prev
    );
    showToast(`${cat.name_en} is now ${updated.is_visible ? 'visible' : 'hidden'}`);
  };

  const moveCategory = async (cat: Category, dir: -1 | 1) => {
    if (!db) return;
    const sorted = [...db.categories].sort((a, b) => a.sort_order - b.sort_order);
    const idx = sorted.findIndex((c) => c.id === cat.id);
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= sorted.length) return;
    const other = sorted[swapIdx];
    await Promise.all([
      dataService.updateCategory(cat.id, { sort_order: other.sort_order }),
      dataService.updateCategory(other.id, { sort_order: cat.sort_order }),
    ]);
    await refreshData();
  };

  const handleDeleteCategory = async (cat: Category) => {
    if (!window.confirm(`Delete category "${cat.name_en}" and its articles?`)) return;
    await dataService.deleteCategory(cat.id);
    await refreshData();
    showToast(`Deleted "${cat.name_en}"`);
  };

  const handleAddGallery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!galUrl.trim()) return;
    const created = await dataService.createGalleryItem({
      image_url: galUrl.trim(),
      caption_en: galCapEn.trim(),
      caption_hi: galCapHi.trim(),
      item_type: galType,
    });
    setDb((prev) =>
      prev ? { ...prev, gallery_items: [created, ...prev.gallery_items] } : prev
    );
    setGalUrl('');
    setGalCapEn('');
    setGalCapHi('');
    setGalCapHiEdited(false);
    showToast('Added photo to gallery');
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revName.trim() || !revCommentEn.trim()) return;
    const created = await dataService.createReview({
      customer_name: revName.trim(),
      rating: revRating,
      comment_en: revCommentEn.trim(),
      comment_hi: revCommentHi.trim(),
      customer_photo_url: revPhotoUrl.trim() || null,
      permission_granted: revPermission,
      is_featured: true,
    });
    setDb((prev) => (prev ? { ...prev, reviews: [created, ...prev.reviews] } : prev));
    setRevName('');
    setRevRating(5);
    setRevCommentEn('');
    setRevCommentHi('');
    setRevCommentHiEdited(false);
    setRevPhotoUrl('');
    setRevPermission(false);
    showToast('Added customer review');
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsDraft) return;
    const updated = await dataService.updateSettings(settingsDraft);
    setDb((prev) => (prev ? { ...prev, shop_settings: updated } : prev));
    setSettingsDraft(updated);
    showToast('Shop settings saved');
  };

  const filteredArticles = useMemo(() => {
    if (!db) return [];
    const q = articleSearch.trim().toLowerCase();
    return db.articles.filter((a) => {
      if (articleCatFilter !== 'all' && a.category_id !== articleCatFilter) return false;
      if (!q) return true;
      return (
        a.article_number.toLowerCase().includes(q) ||
        a.title_en.toLowerCase().includes(q) ||
        a.title_hi.toLowerCase().includes(q) ||
        a.fit_or_type.toLowerCase().includes(q)
      );
    });
  }, [db, articleSearch, articleCatFilter]);

  const filteredInquiries = useMemo(() => {
    const q = inquirySearch.trim().toLowerCase();
    return inquiries.filter((r) => {
      if (inquiryFilter === 'new' && !r.is_new_customer) return false;
      if (inquiryFilter === 'returning' && r.is_new_customer) return false;
      if (inquiryFilter === 'sold' && !r.is_sold) return false;
      if (inquiryFilter === 'inquiry' && r.is_sold) return false;
      if (!q) return true;
      return (
        r.customer_name.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.article_number.toLowerCase().includes(q) ||
        r.pincode.toLowerCase().includes(q)
      );
    });
  }, [inquiries, inquirySearch, inquiryFilter]);

  const toggleInquirySold = async (row: CustomerInquiry) => {
    const nextSold = !row.is_sold;
    const token = window.localStorage.getItem('bombay_nx_admin_token');
    try {
      const res = await fetch(`/api/inquiries/${row.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'x-admin-token': token } : {}),
        },
        body: JSON.stringify({ is_sold: nextSold }),
      });
      if (!res.ok) throw new Error('Failed to update status');
      const updatedRow = (await res.json()) as CustomerInquiry;
      setInquiries((prev) =>
        prev.map((item) => (item.id === row.id ? updatedRow : item))
      );
      showToast(`${row.customer_name} marked as ${nextSold ? 'Sold / Delivered' : 'Just Inquiry'}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const deleteInquiry = async (row: CustomerInquiry) => {
    if (!window.confirm(`Delete inquiry from ${row.customer_name} (#${row.article_number})?`)) return;
    const token = window.localStorage.getItem('bombay_nx_admin_token');
    const res = await fetch(`/api/inquiries/${row.id}`, {
      method: 'DELETE',
      headers: token ? { 'x-admin-token': token } : undefined,
    });
    if (res.ok) {
      setInquiries((prev) => prev.filter((item) => item.id !== row.id));
      showToast('Deleted inquiry');
    }
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-muted text-sm">
        Checking session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-surface border border-border rounded-2xl shadow-soft p-8">
          <div className="flex justify-center mb-6">
            <LogoMark href="/" />
          </div>
          <div className="text-center mb-6">
            <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-accent font-semibold mb-1">
              <Lock className="w-3.5 h-3.5" />
              <span>Store Admin Access</span>
            </div>
            <h1 className="font-editorial text-2xl font-semibold text-primary">
              BOMBAY NX Admin Panel
            </h1>
          </div>

          {authError && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {authError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-primary mb-1">
                Username
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                className="w-full px-4 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-primary mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
            </div>
            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 rounded-full bg-accent hover:bg-accent-hover disabled:opacity-60 text-white text-xs uppercase tracking-[0.16em] font-semibold transition-colors"
            >
              {authLoading ? 'Signing in...' : 'Sign In to Admin'}
            </button>
          </form>

          {DATA_MODE === 'local' && (
            <div className="mt-5 p-3 rounded-xl bg-[#F5F1EB] border border-border text-[11px] text-muted text-center">
              Local dev default credentials are configured in <code className="text-primary font-semibold">.env.local</code>{' '}
              (<code className="text-primary">admin</code> / <code className="text-primary">bombaynx1995</code>).
            </div>
          )}

          <div className="mt-5 text-center">
            <Link href="/" className="text-xs text-accent hover:underline">
              ← Back to Public Catalog
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const totalCategories = db?.categories.length ?? 0;
  const activeArticles = db?.articles.filter((a) => a.is_active).length ?? 0;
  const lowStockArticles = db?.articles.filter((a) => a.quantity > 0 && a.quantity <= 5) ?? [];
  const outOfStockCount = db?.articles.filter((a) => a.quantity <= 0).length ?? 0;

  const handleAddUgcVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ugcUrl.trim()) return;
    setUgcSaving(true);
    try {
      const attached = db?.articles.find((a) => a.id === ugcArticleId);
      const token = window.localStorage.getItem('bombay_nx_admin_token');
      const res = await fetch('/api/ugc', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'x-admin-token': token } : {}),
        },
        body: JSON.stringify({
          video_url: ugcUrl.trim(),
          title_en: ugcTitleEn.trim(),
          title_hi: ugcTitleHi.trim(),
          article_id: attached?.id || null,
          article_number: attached?.article_number || null,
          is_active: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add UGC video');
      setDb((prev) =>
        prev ? { ...prev, ugc_videos: [data as UgcVideo, ...(prev.ugc_videos ?? [])] } : prev
      );
      setUgcUrl('');
      setUgcTitleEn('');
      setUgcTitleHi('');
      setUgcTitleHiEdited(false);
      setUgcArticleId('');
      showToast('Added UGC video');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add UGC video');
    } finally {
      setUgcSaving(false);
    }
  };

  const toggleUgcActive = async (vid: UgcVideo) => {
    const token = window.localStorage.getItem('bombay_nx_admin_token');
    const res = await fetch(`/api/ugc/${vid.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'x-admin-token': token } : {}),
      },
      body: JSON.stringify({ is_active: !vid.is_active }),
    });
    if (res.ok) {
      const updated = (await res.json()) as UgcVideo;
      setDb((prev) =>
        prev
          ? {
              ...prev,
              ugc_videos: (prev.ugc_videos ?? []).map((v) => (v.id === vid.id ? updated : v)),
            }
          : prev
      );
      showToast(`Video is now ${updated.is_active ? 'visible' : 'hidden'}`);
    }
  };

  const deleteUgcVideo = async (vid: UgcVideo) => {
    if (!window.confirm('Delete this UGC video?')) return;
    const token = window.localStorage.getItem('bombay_nx_admin_token');
    const res = await fetch(`/api/ugc/${vid.id}`, {
      method: 'DELETE',
      headers: token ? { 'x-admin-token': token } : undefined,
    });
    if (res.ok) {
      setDb((prev) =>
        prev
          ? { ...prev, ugc_videos: (prev.ugc_videos ?? []).filter((v) => v.id !== vid.id) }
          : prev
      );
      showToast('Deleted UGC video');
    }
  };

  const tabs: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'articles', label: 'Articles & Stock', icon: Shirt },
    { id: 'categories', label: 'Categories', icon: FolderKanban },
    { id: 'customers', label: `Customers (${inquiries.length})`, icon: Users },
    { id: 'ugc', label: `UGC Videos (${db?.ugc_videos?.length ?? 0})`, icon: Video },
    { id: 'gallery', label: 'Gallery', icon: ImageIcon },
    { id: 'reviews', label: 'Reviews', icon: MessageSquareQuote },
    { id: 'settings', label: 'Shop Settings', icon: Settings },
  ];

  const categoryName = (id: string) =>
    db?.categories.find((c) => c.id === id)?.name_en ?? 'Unknown';

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Admin Top Bar */}
      <header className="sticky top-0 z-40 bg-surface border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-[72px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <LogoMark href="/" />
            <p className="hidden md:block text-xs font-semibold text-muted border-l border-border pl-3">
              Admin Panel
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setEditingArticle('new')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Add Article</span>
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-border text-xs font-medium text-primary hover:bg-background"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">View Store</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-full border border-border text-xs font-medium text-muted hover:text-rose-600 hover:border-rose-200"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        {/* Tab Nav */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto border-t border-border/70">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === tab.id
                    ? 'border-accent text-accent'
                    : 'border-transparent text-muted hover:text-primary'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        {loading && !db ? (
          <div className="text-center py-20 text-muted text-sm">Loading store data...</div>
        ) : (
          db && (
            <>
              {/* OVERVIEW TAB */}
              {activeTab === 'overview' && (
                <div className="space-y-8">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-surface border border-border rounded-2xl p-5 shadow-card">
                      <p className="text-xs text-muted uppercase tracking-wider font-medium">Categories</p>
                      <p className="font-editorial text-3xl font-semibold text-primary mt-2">{totalCategories}</p>
                    </div>
                    <div className="bg-surface border border-border rounded-2xl p-5 shadow-card">
                      <p className="text-xs text-muted uppercase tracking-wider font-medium">Active Articles</p>
                      <p className="font-editorial text-3xl font-semibold text-primary mt-2">{activeArticles}</p>
                    </div>
                    <div className="bg-surface border border-amber-200 rounded-2xl p-5 shadow-card">
                      <p className="text-xs text-amber-700 uppercase tracking-wider font-medium">Low Stock (≤5)</p>
                      <p className="font-editorial text-3xl font-semibold text-amber-700 mt-2">{lowStockArticles.length}</p>
                    </div>
                    <div className="bg-surface border border-rose-200 rounded-2xl p-5 shadow-card">
                      <p className="text-xs text-rose-700 uppercase tracking-wider font-medium">Out of Stock</p>
                      <p className="font-editorial text-3xl font-semibold text-rose-700 mt-2">{outOfStockCount}</p>
                    </div>
                  </div>

                  {/* Low Stock Alerts with 1-tap + updater */}
                  <div className="bg-surface border border-border rounded-2xl p-6 shadow-card">
                    <div className="flex items-center justify-between gap-4 mb-4">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5 text-amber-600" />
                        <h2 className="font-editorial text-xl font-semibold text-primary">
                          Low Stock & Restock Alerts
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('articles')}
                        className="text-xs font-semibold text-accent hover:underline"
                      >
                        Manage All →
                      </button>
                    </div>

                    {lowStockArticles.length === 0 && outOfStockCount === 0 ? (
                      <p className="text-sm text-muted">All articles are comfortably stocked.</p>
                    ) : (
                      <div className="divide-y divide-border">
                        {db.articles
                          .filter((a) => a.quantity <= 5)
                          .slice(0, 8)
                          .map((art) => (
                            <div
                              key={art.id}
                              className="py-3 flex flex-wrap items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <img
                                  src={art.image_url}
                                  alt={art.title_en}
                                  className="w-10 h-12 rounded-lg object-cover border border-border shrink-0"
                                />
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-primary truncate">
                                    <span className="text-accent mr-1.5">#{art.article_number}</span>
                                    {art.title_en}
                                  </p>
                                  <p className="text-xs text-muted">{categoryName(art.category_id)}</p>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => adjustStock(art, -1)}
                                  className="w-8 h-8 rounded-full border border-border flex items-center justify-center hover:bg-background"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span
                                  className={`min-w-[3.5rem] text-center text-xs font-semibold px-2 py-1 rounded-full ${
                                    art.quantity === 0
                                      ? 'bg-rose-50 text-rose-700'
                                      : 'bg-amber-50 text-amber-700'
                                  }`}
                                >
                                  {art.quantity} pcs
                                </span>
                                <button
                                  type="button"
                                  onClick={() => adjustStock(art, 1)}
                                  className="w-8 h-8 rounded-full border border-border flex items-center justify-center hover:bg-background"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ARTICLES & INVENTORY TAB */}
              {activeTab === 'articles' && (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 flex-1">
                      <div className="relative w-full sm:w-64">
                        <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={articleSearch}
                          onChange={(e) => setArticleSearch(e.target.value)}
                          placeholder="Search article # or name..."
                          className="w-full pl-9 pr-3 py-2 rounded-full border border-border bg-surface text-sm"
                        />
                      </div>
                      <select
                        value={articleCatFilter}
                        onChange={(e) => setArticleCatFilter(e.target.value)}
                        className="px-3.5 py-2 rounded-full border border-border bg-surface text-sm"
                      >
                        <option value="all">All Categories</option>
                        {db.categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name_en}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => setEditingArticle('new')}
                      className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-accent hover:bg-accent-hover text-white text-xs uppercase tracking-[0.12em] font-semibold"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Article</span>
                    </button>
                  </div>

                  <div className="bg-surface border border-border rounded-2xl shadow-card overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse min-w-[780px]">
                        <thead>
                          <tr className="bg-background border-b border-border text-[11px] uppercase tracking-wider text-muted">
                            <th className="py-3 px-4">Article</th>
                            <th className="py-3 px-4">Category</th>
                            <th className="py-3 px-4">Cost (₹)</th>
                            <th className="py-3 px-4">Selling (₹)</th>
                            <th className="py-3 px-4">Sizes</th>
                            <th className="py-3 px-4">Quick Stock</th>
                            <th className="py-3 px-4">Status</th>
                            <th className="py-3 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border text-sm">
                          {filteredArticles.map((art) => (
                            <tr key={art.id} className="hover:bg-background/60">
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-3">
                                  <img
                                    src={art.image_url}
                                    alt={art.title_en}
                                    className="w-11 h-14 rounded-lg object-cover border border-border shrink-0"
                                  />
                                  <div>
                                    <span className="inline-block px-2 py-0.5 rounded bg-primary text-white text-[10px] font-semibold tracking-wider mb-1">
                                      #{art.article_number}
                                    </span>
                                    <p className="font-semibold text-primary leading-snug">{art.title_en}</p>
                                    <p className="text-xs text-muted">
                                      {art.fit_or_type}
                                      {typeof art.price === 'number' && art.price > 0 && (
                                        <span className="ml-2 font-semibold text-accent">
                                          ₹{Number(art.price).toLocaleString('en-IN')}
                                        </span>
                                      )}
                                      {art.hide_quantity && (
                                        <span className="ml-2 inline-block px-1.5 py-0.5 rounded bg-background border border-border text-[10px] text-muted">
                                          Qty hidden
                                        </span>
                                      )}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-4 text-xs text-muted">{categoryName(art.category_id)}</td>
                              <td className="py-3 px-4">
                                <div className="relative w-24">
                                  <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[11px] text-muted font-semibold">
                                    ₹
                                  </span>
                                  <input
                                    key={`${art.id}-cost-${art.cost_price ?? ''}`}
                                    type="number"
                                    min={0}
                                    step={1}
                                    defaultValue={art.cost_price ?? ''}
                                    placeholder="Actual"
                                    onBlur={(e) => updateInlineCostPrice(art, e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        (e.target as HTMLInputElement).blur();
                                      }
                                    }}
                                    className="w-full pl-5 pr-1.5 py-1.5 rounded-lg border border-border bg-background text-xs font-medium text-primary focus:outline-none focus:ring-2 focus:ring-accent/30"
                                    aria-label={`Actual cost for ${art.article_number}`}
                                  />
                                </div>
                              </td>
                              <td className="py-3 px-4">
                                <div className="relative w-24">
                                  <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[11px] text-muted font-semibold">
                                    ₹
                                  </span>
                                  <input
                                    key={`${art.id}-${art.price ?? ''}`}
                                    type="number"
                                    min={0}
                                    step={1}
                                    defaultValue={art.price ?? ''}
                                    placeholder="Sell"
                                    onBlur={(e) => updateInlinePrice(art, e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        (e.target as HTMLInputElement).blur();
                                      }
                                    }}
                                    className="w-full pl-5 pr-1.5 py-1.5 rounded-lg border border-border bg-surface text-xs font-semibold text-primary focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
                                    aria-label={`Selling price for ${art.article_number}`}
                                  />
                                </div>
                                {typeof art.cost_price === 'number' &&
                                  typeof art.price === 'number' &&
                                  art.price > 0 && (
                                    <p
                                      className={`text-[10px] font-semibold mt-0.5 ${
                                        art.price - art.cost_price >= 0
                                          ? 'text-emerald-700'
                                          : 'text-rose-600'
                                      }`}
                                    >
                                      Profit: ₹{(art.price - art.cost_price).toLocaleString('en-IN')}
                                    </p>
                                  )}
                              </td>
                              <td className="py-3 px-4 text-xs text-primary">{art.sizes.join(', ')}</td>
                              <td className="py-3 px-4">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => adjustStock(art, -1)}
                                    className="w-8 h-8 rounded-full border border-border flex items-center justify-center hover:bg-surface active:scale-95"
                                    aria-label="Decrease stock"
                                  >
                                    <Minus className="w-3.5 h-3.5" />
                                  </button>
                                  <span className="min-w-[2.5rem] text-center font-semibold text-primary">
                                    {art.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => adjustStock(art, 1)}
                                    className="w-8 h-8 rounded-full border border-border flex items-center justify-center hover:bg-surface active:scale-95"
                                    aria-label="Increase stock"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                              <td className="py-3 px-4">
                                <span
                                  className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                                    art.quantity <= 0
                                      ? 'bg-rose-50 text-rose-700'
                                      : art.quantity <= 5
                                      ? 'bg-amber-50 text-amber-700'
                                      : 'bg-emerald-50 text-emerald-700'
                                  }`}
                                >
                                  {art.quantity <= 0
                                    ? 'Out of Stock'
                                    : art.quantity <= 5
                                    ? 'Low Stock'
                                    : 'In Stock'}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setEditingArticle(art)}
                                    className="p-2 rounded-lg border border-border hover:border-accent text-primary"
                                    aria-label="Edit article"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteArticle(art)}
                                    className="p-2 rounded-lg border border-border hover:border-rose-300 text-rose-600"
                                    aria-label="Delete article"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* CATEGORIES TAB */}
              {activeTab === 'categories' && (
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-editorial text-2xl font-semibold text-primary">
                      Category Manager
                    </h2>
                    <button
                      type="button"
                      onClick={() => setEditingCategory('new')}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-accent hover:bg-accent-hover text-white text-xs uppercase tracking-[0.12em] font-semibold"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Category</span>
                    </button>
                  </div>

                  <div className="grid gap-3">
                    {[...db.categories]
                      .sort((a, b) => a.sort_order - b.sort_order)
                      .map((cat, idx, arr) => (
                        <div
                          key={cat.id}
                          className={`bg-surface border border-border rounded-2xl p-4 shadow-card flex flex-wrap items-center justify-between gap-4 ${
                            cat.is_visible ? '' : 'opacity-60'
                          }`}
                        >
                          <div className="flex items-center gap-4 min-w-0">
                            <img
                              src={cat.cover_image_url}
                              alt={cat.name_en}
                              className="w-16 h-12 rounded-lg object-cover border border-border shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="font-editorial text-lg font-semibold text-primary">
                                  {cat.name_en}
                                </h3>
                                <span className="text-sm font-devanagari text-muted">
                                  ({cat.name_hi})
                                </span>
                                {cat.is_special_section && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#F5EFE9] text-accent text-[10px] font-semibold uppercase">
                                    Special Banner
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-muted truncate max-w-md">
                                /collections/{cat.slug}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveCategory(cat, -1)}
                              className="p-2 rounded-lg border border-border disabled:opacity-30 hover:bg-background"
                              title="Move up"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === arr.length - 1}
                              onClick={() => moveCategory(cat, 1)}
                              className="p-2 rounded-lg border border-border disabled:opacity-30 hover:bg-background"
                              title="Move down"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleCategoryVisibility(cat)}
                              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-medium ${
                                cat.is_visible
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                  : 'border-border bg-background text-muted'
                              }`}
                            >
                              {cat.is_visible ? (
                                <>
                                  <Eye className="w-3.5 h-3.5" /> Visible
                                </>
                              ) : (
                                <>
                                  <EyeOff className="w-3.5 h-3.5" /> Hidden
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingCategory(cat)}
                              className="p-2 rounded-lg border border-border hover:border-accent"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCategory(cat)}
                              className="p-2 rounded-lg border border-border hover:border-rose-300 text-rose-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* CUSTOMERS & INQUIRIES TAB */}
              {activeTab === 'customers' && (
                <div className="space-y-6">
                  {/* Live Profit, Growth & Monthly/Yearly Analytics + PDF/Markdown Export */}
                  <SalesAnalytics inquiries={inquiries} articles={db.articles} />

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-surface border border-border rounded-2xl p-5 shadow-card">
                      <p className="text-xs text-muted uppercase tracking-wider font-medium">Total Inquiries</p>
                      <p className="font-editorial text-3xl font-semibold text-primary mt-2">{inquiries.length}</p>
                    </div>
                    <div className="bg-surface border border-accent/40 rounded-2xl p-5 shadow-card">
                      <p className="text-xs text-accent uppercase tracking-wider font-medium">New (10% OFF)</p>
                      <p className="font-editorial text-3xl font-semibold text-accent mt-2">
                        {inquiries.filter((r) => r.is_new_customer).length}
                      </p>
                    </div>
                    <div className="bg-surface border border-emerald-200 rounded-2xl p-5 shadow-card">
                      <p className="text-xs text-emerald-700 uppercase tracking-wider font-medium">Sold / Delivered</p>
                      <p className="font-editorial text-3xl font-semibold text-emerald-700 mt-2">
                        {inquiries.filter((r) => r.is_sold).length}
                      </p>
                    </div>
                    <div className="bg-surface border border-border rounded-2xl p-5 shadow-card">
                      <p className="text-xs text-muted uppercase tracking-wider font-medium">Just Inquiry</p>
                      <p className="font-editorial text-3xl font-semibold text-primary mt-2">
                        {inquiries.filter((r) => !r.is_sold).length}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {([
                        { id: 'all', label: 'All' },
                        { id: 'new', label: 'New (10%)' },
                        { id: 'returning', label: 'Returning' },
                        { id: 'sold', label: 'Sold' },
                        { id: 'inquiry', label: 'Just Inquiry' },
                      ] as const).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setInquiryFilter(f.id)}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                            inquiryFilter === f.id
                              ? 'bg-accent text-white'
                              : 'bg-surface border border-border text-primary hover:border-accent'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>

                    <div className="relative w-full md:w-72">
                      <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={inquirySearch}
                        onChange={(e) => setInquirySearch(e.target.value)}
                        placeholder="Search name, email, article #, PIN..."
                        className="w-full pl-9 pr-3 py-2 rounded-full border border-border bg-surface text-sm"
                      />
                    </div>
                  </div>

                  <p className="text-xs text-muted bg-[#F5F1EB] border border-border rounded-xl px-4 py-2.5">
                    Click <strong className="text-primary">Sold</strong> once a customer&apos;s first order is completed / delivered. After that, the same email automatically becomes <strong className="text-primary">Returning</strong> and won&apos;t receive the first-order discount again.
                  </p>

                  <div className="bg-surface border border-border rounded-2xl shadow-card overflow-hidden">
                    {filteredInquiries.length === 0 ? (
                      <div className="p-12 text-center text-sm text-muted">
                        No verified customer inquiries yet. When shoppers verify their email via &ldquo;Ask on WhatsApp&rdquo;, they&apos;ll appear here!
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[820px]">
                          <thead>
                            <tr className="bg-background border-b border-border text-[11px] uppercase tracking-wider text-muted">
                              <th className="py-3 px-4">Customer</th>
                              <th className="py-3 px-4">Address &amp; PIN</th>
                              <th className="py-3 px-4">Article &amp; Size</th>
                              <th className="py-3 px-4">Cost / Sale / Profit</th>
                              <th className="py-3 px-4">Type</th>
                              <th className="py-3 px-4">Status (Sold / Inquiry)</th>
                              <th className="py-3 px-4 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border text-sm">
                            {filteredInquiries.map((row) => (
                              <tr key={row.id} className="hover:bg-background/60">
                                <td className="py-3.5 px-4">
                                  <p className="font-semibold text-primary">{row.customer_name}</p>
                                  <p className="text-xs text-muted">{row.email}</p>
                                  {row.created_at && (
                                    <p className="text-[10px] text-muted mt-0.5">
                                      {new Date(row.created_at).toLocaleString('en-IN', {
                                        day: '2-digit',
                                        month: 'short',
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })}
                                    </p>
                                  )}
                                </td>
                                <td className="py-3.5 px-4 text-xs text-primary/90 max-w-[220px]">
                                  <p className="line-clamp-2">{row.address}</p>
                                  <span className="inline-block mt-1 px-2 py-0.5 rounded bg-background border border-border text-[10px] font-semibold">
                                    PIN: {row.pincode}
                                  </span>
                                </td>
                                <td className="py-3.5 px-4">
                                  <span className="inline-block px-2 py-0.5 rounded bg-primary text-white text-[10px] font-semibold tracking-wider mb-1">
                                    #{row.article_number}
                                  </span>
                                  <p className="text-xs font-medium text-primary line-clamp-1">
                                    {row.article_title}
                                  </p>
                                  <p className="text-[11px] text-muted mt-0.5">
                                    Size: <span className="font-semibold text-primary">{row.size || 'Any'}</span>
                                  </p>
                                  {row.is_sold && row.sold_at && (
                                    <p className="text-[10px] text-emerald-700 font-medium mt-0.5">
                                      Sold:{' '}
                                      {new Date(row.sold_at).toLocaleDateString('en-IN', {
                                        day: '2-digit',
                                        month: 'short',
                                        year: 'numeric',
                                      })}
                                    </p>
                                  )}
                                </td>
                                <td className="py-3.5 px-4 text-[11px] whitespace-nowrap">
                                  {(() => {
                                    const art = db.articles.find(
                                      (a) =>
                                        (row.article_id && a.id === row.article_id) ||
                                        a.article_number.toUpperCase() === row.article_number.toUpperCase()
                                    );
                                    const effCost =
                                      typeof row.cost_price === 'number'
                                        ? row.cost_price
                                        : typeof art?.cost_price === 'number'
                                        ? art.cost_price
                                        : null;
                                    const effSale =
                                      typeof row.sale_price === 'number'
                                        ? row.sale_price
                                        : typeof row.article_price === 'number'
                                        ? Math.round(
                                            row.article_price * (1 - Number(row.discount_percent || 0) / 100)
                                          )
                                        : typeof art?.price === 'number'
                                        ? Math.round(
                                            art.price * (1 - Number(row.discount_percent || 0) / 100)
                                          )
                                        : null;
                                    const effProfit =
                                      typeof row.profit === 'number'
                                        ? row.profit
                                        : effSale !== null && effCost !== null
                                        ? effSale - effCost
                                        : null;
                                    return (
                                      <div className="space-y-0.5">
                                        <p className="text-muted">
                                          Cost: <span className="text-primary font-medium">{effCost !== null ? `₹${Math.round(effCost).toLocaleString('en-IN')}` : '—'}</span>
                                        </p>
                                        <p className="text-muted">
                                          Sale: <span className="text-accent font-semibold">{effSale !== null ? `₹${Math.round(effSale).toLocaleString('en-IN')}` : '—'}</span>
                                        </p>
                                        <p className={effProfit !== null && effProfit < 0 ? 'text-rose-600 font-bold' : 'text-emerald-700 font-bold'}>
                                          Profit: {effProfit !== null ? `₹${Math.round(effProfit).toLocaleString('en-IN')}` : '—'}
                                        </p>
                                      </div>
                                    );
                                  })()}
                                </td>
                                <td className="py-3.5 px-4">
                                  {row.is_new_customer && row.discount_percent > 0 ? (
                                    <span className="inline-flex px-2.5 py-1 rounded-full bg-[#F5EFE9] border border-accent/40 text-accent text-[11px] font-semibold whitespace-nowrap">
                                      New • {row.discount_percent}% OFF
                                    </span>
                                  ) : row.is_new_customer ? (
                                    <span className="inline-flex px-2.5 py-1 rounded-full bg-[#F5EFE9] border border-border text-primary text-[11px] font-semibold whitespace-nowrap">
                                      New Customer
                                    </span>
                                  ) : (
                                    <span className="inline-flex px-2.5 py-1 rounded-full bg-background border border-border text-muted text-[11px] font-medium whitespace-nowrap">
                                      Returning
                                    </span>
                                  )}
                                </td>
                                <td className="py-3.5 px-4">
                                  <div className="inline-flex items-center rounded-full border border-border bg-background p-0.5 gap-0.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (row.is_sold) toggleInquirySold(row);
                                      }}
                                      className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap ${
                                        !row.is_sold
                                          ? 'bg-amber-100 text-amber-800 shadow-sm'
                                          : 'text-muted hover:text-primary'
                                      }`}
                                    >
                                      Just Inquiry
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (!row.is_sold) toggleInquirySold(row);
                                      }}
                                      className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap ${
                                        row.is_sold
                                          ? 'bg-emerald-600 text-white shadow-sm'
                                          : 'text-emerald-700 hover:bg-emerald-50'
                                      }`}
                                    >
                                      ✓ Sold
                                    </button>
                                  </div>
                                </td>
                                <td className="py-3.5 px-4 text-right">
                                  <button
                                    type="button"
                                    onClick={() => deleteInquiry(row)}
                                    className="p-2 rounded-lg border border-border hover:border-rose-300 text-rose-600"
                                    aria-label="Delete inquiry"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* UGC VIDEOS TAB */}
              {activeTab === 'ugc' && (
                <div className="space-y-8">
                  <form
                    onSubmit={handleAddUgcVideo}
                    className="bg-surface border border-border rounded-2xl p-6 shadow-card space-y-4"
                  >
                    <div>
                      <h2 className="font-editorial text-xl font-semibold text-primary">
                        Add UGC / Style Reel Video
                      </h2>
                      <p className="text-xs text-muted mt-0.5">
                        Paste a <strong>Google Drive share link</strong> (set sharing to{' '}
                        <span className="font-semibold text-primary">&ldquo;Anyone with the link → Viewer&rdquo;</span>)
                        or a direct MP4/Cloudinary video URL. Videos autoplay muted when shoppers scroll to the UGC section.
                      </p>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-primary mb-1">
                          Google Drive / Video URL *
                        </label>
                        <input
                          type="url"
                          required
                          value={ugcUrl}
                          onChange={(e) => setUgcUrl(e.target.value)}
                          placeholder="https://drive.google.com/file/d/.../view?usp=sharing"
                          className="w-full px-3.5 py-2 rounded-xl border border-border text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-primary mb-1">
                          Attach Product (Buy Now Button)
                        </label>
                        <select
                          value={ugcArticleId}
                          onChange={(e) => setUgcArticleId(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-xl border border-border text-sm bg-surface"
                        >
                          <option value="">— No product attached (optional) —</option>
                          {db.articles.map((a) => (
                            <option key={a.id} value={a.id}>
                              #{a.article_number} — {a.title_en}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-primary mb-1">
                          Caption / Title (English, optional)
                        </label>
                        <input
                          type="text"
                          value={ugcTitleEn}
                          onChange={(e) => {
                            setUgcTitleEn(e.target.value);
                            if (!e.target.value.trim()) setUgcTitleHiEdited(false);
                          }}
                          placeholder="e.g. Festive Kurta Look"
                          className="w-full px-3.5 py-2 rounded-xl border border-border text-sm"
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-xs font-semibold text-primary">
                            Caption / Title (Hindi)
                          </label>
                          <TranslateButton
                            loading={ugcTranslate.translating}
                            disabled={!ugcTitleEn.trim()}
                            onClick={() => {
                              setUgcTitleHiEdited(false);
                              ugcTranslate.translateNow();
                            }}
                          />
                        </div>
                        <input
                          type="text"
                          value={ugcTitleHi}
                          onChange={(e) => {
                            setUgcTitleHiEdited(true);
                            setUgcTitleHi(e.target.value);
                          }}
                          placeholder="ऑटो-अनुवाद या स्वयं लिखें"
                          className="w-full px-3.5 py-2 rounded-xl border border-border text-sm font-devanagari"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={ugcSaving}
                      className="px-6 py-2.5 rounded-full bg-accent hover:bg-accent-hover disabled:opacity-60 text-white text-xs uppercase tracking-[0.12em] font-semibold"
                    >
                      {ugcSaving ? 'Saving...' : 'Add UGC Video'}
                    </button>
                  </form>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {(db.ugc_videos ?? []).length === 0 ? (
                      <div className="sm:col-span-2 lg:col-span-3 bg-surface border border-border rounded-2xl p-10 text-center text-sm text-muted">
                        No UGC videos added yet. Add your first Google Drive share link above!
                      </div>
                    ) : (
                      (db.ugc_videos ?? []).map((vid) => {
                        const attached = db.articles.find(
                          (a) =>
                            (vid.article_id && a.id === vid.article_id) ||
                            (vid.article_number && a.article_number === vid.article_number)
                        );
                        return (
                          <div
                            key={vid.id}
                            className={`bg-surface border border-border rounded-2xl p-4 shadow-card flex flex-col gap-3 ${
                              vid.is_active ? '' : 'opacity-60'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-primary line-clamp-1">
                                  {vid.title_en || attached?.title_en || 'UGC Video'}
                                </p>
                                {attached && (
                                  <span className="inline-block mt-1 px-2 py-0.5 rounded bg-primary text-white text-[10px] font-semibold tracking-wider">
                                    #{attached.article_number}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => toggleUgcActive(vid)}
                                  className={`p-1.5 rounded-lg border text-xs ${
                                    vid.is_active
                                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                      : 'border-border bg-background text-muted'
                                  }`}
                                  title={vid.is_active ? 'Visible (click to hide)' : 'Hidden (click to show)'}
                                >
                                  {vid.is_active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteUgcVideo(vid)}
                                  className="p-1.5 rounded-lg border border-border text-rose-600 hover:border-rose-300"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <p className="text-[11px] text-muted truncate" title={vid.video_url}>
                              {vid.video_url}
                            </p>

                            <a
                              href={vid.video_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
                            >
                              <ExternalLink className="w-3 h-3" />
                              Open Source Video
                            </a>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {/* GALLERY TAB */}
              {activeTab === 'gallery' && (
                <div className="space-y-8">
                  <form
                    onSubmit={handleAddGallery}
                    className="bg-surface border border-border rounded-2xl p-6 shadow-card space-y-4"
                  >
                    <h2 className="font-editorial text-xl font-semibold text-primary">
                      Add Gallery Photo
                    </h2>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="sm:col-span-2 flex gap-2">
                        <input
                          type="text"
                          required
                          value={galUrl}
                          onChange={(e) => setGalUrl(e.target.value)}
                          placeholder="Image URL or upload →"
                          className="flex-1 px-3.5 py-2 rounded-xl border border-border text-sm"
                        />
                        <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border hover:border-accent text-xs font-semibold cursor-pointer shrink-0">
                          <Upload className="w-3.5 h-3.5 text-accent" />
                          <span>{galUploading ? '...' : 'Upload'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const input = e.target;
                              const file = input.files?.[0];
                              if (!file) return;
                              setGalUploading(true);
                              try {
                                const res = await dataService.uploadMedia(file, 'catalog');
                                setGalUrl(res.url);
                                if (res.format === 'webp') {
                                  showToast(`Uploaded WebP (${formatBytes(res.originalBytes)} → ${formatBytes(res.savedBytes)})`);
                                }
                              } catch (err) {
                                showToast(err instanceof Error ? err.message : 'Upload failed');
                              } finally {
                                setGalUploading(false);
                                input.value = '';
                              }
                            }}
                          />
                        </label>
                      </div>
                      <select
                        value={galType}
                        onChange={(e) => setGalType(e.target.value as GalleryItemType)}
                        className="px-3.5 py-2 rounded-xl border border-border text-sm bg-surface"
                      >
                        <option value="store">Store Interior</option>
                        <option value="lookbook">Lookbook</option>
                        <option value="product">Featured Product</option>
                      </select>
                      <button
                        type="submit"
                        className="px-5 py-2 rounded-full bg-accent hover:bg-accent-hover text-white text-xs uppercase tracking-[0.12em] font-semibold"
                      >
                        Add Photo
                      </button>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-semibold text-primary mb-1">Caption (English)</label>
                        <input
                          type="text"
                          value={galCapEn}
                          onChange={(e) => {
                            setGalCapEn(e.target.value);
                            if (!e.target.value.trim()) setGalCapHiEdited(false);
                          }}
                          placeholder="e.g. Inside our Bade Chowk showroom"
                          className="w-full px-3.5 py-2 rounded-xl border border-border text-sm"
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-[11px] font-semibold text-primary">Caption (Hindi)</label>
                          <TranslateButton
                            loading={galTranslate.translating}
                            disabled={!galCapEn.trim()}
                            onClick={() => {
                              setGalCapHiEdited(false);
                              galTranslate.translateNow();
                            }}
                          />
                        </div>
                        <input
                          type="text"
                          value={galCapHi}
                          onChange={(e) => {
                            setGalCapHiEdited(true);
                            setGalCapHi(e.target.value);
                          }}
                          placeholder="ऑटो-अनुवाद या स्वयं लिखें"
                          className="w-full px-3.5 py-2 rounded-xl border border-border text-sm font-devanagari"
                        />
                      </div>
                    </div>
                  </form>

                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {db.gallery_items.map((item) => (
                      <div
                        key={item.id}
                        className="bg-surface border border-border rounded-2xl overflow-hidden shadow-card flex flex-col"
                      >
                        <div className="aspect-[4/5] bg-background overflow-hidden">
                          <img
                            src={item.image_url}
                            alt={item.caption_en}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="p-3 flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-[10px] uppercase tracking-wider text-accent font-semibold">
                              {item.item_type}
                            </span>
                            <p className="text-xs text-primary line-clamp-2">{item.caption_en}</p>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              await dataService.deleteGalleryItem(item.id);
                              setDb((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      gallery_items: prev.gallery_items.filter(
                                        (g) => g.id !== item.id
                                      ),
                                    }
                                  : prev
                              );
                              showToast('Removed photo');
                            }}
                            className="p-1.5 rounded-lg border border-border text-rose-600 hover:border-rose-300 shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* REVIEWS TAB */}
              {activeTab === 'reviews' && (
                <div className="space-y-8">
                  <form
                    onSubmit={handleAddReview}
                    className="bg-surface border border-border rounded-2xl p-6 shadow-card space-y-4"
                  >
                    <h2 className="font-editorial text-xl font-semibold text-primary">
                      Add Customer Review
                    </h2>
                    <div className="grid sm:grid-cols-3 gap-4">
                      <input
                        type="text"
                        required
                        value={revName}
                        onChange={(e) => setRevName(e.target.value)}
                        placeholder="Customer Name *"
                        className="px-3.5 py-2 rounded-xl border border-border text-sm"
                      />
                      <select
                        value={revRating}
                        onChange={(e) => setRevRating(Number(e.target.value))}
                        className="px-3.5 py-2 rounded-xl border border-border text-sm bg-surface"
                      >
                        {[5, 4, 3, 2, 1].map((n) => (
                          <option key={n} value={n}>
                            {n} Stars
                          </option>
                        ))}
                      </select>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={revPhotoUrl}
                          onChange={(e) => setRevPhotoUrl(e.target.value)}
                          placeholder="Customer photo (optional)"
                          className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-border text-sm"
                        />
                        <label className="px-3 py-2 rounded-xl border border-border hover:border-accent text-xs font-semibold cursor-pointer shrink-0 flex items-center">
                          {revUploading ? '...' : 'Upload'}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const input = e.target;
                              const file = input.files?.[0];
                              if (!file) return;
                              setRevUploading(true);
                              try {
                                const res = await dataService.uploadMedia(file, 'catalog');
                                setRevPhotoUrl(res.url);
                                if (res.format === 'webp') {
                                  showToast(`Uploaded WebP (${formatBytes(res.originalBytes)} → ${formatBytes(res.savedBytes)})`);
                                }
                              } catch (err) {
                                showToast(err instanceof Error ? err.message : 'Upload failed');
                              } finally {
                                setRevUploading(false);
                                input.value = '';
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-semibold text-primary mb-1">Review comment (English) *</label>
                        <textarea
                          rows={2}
                          required
                          value={revCommentEn}
                          onChange={(e) => {
                            setRevCommentEn(e.target.value);
                            if (!e.target.value.trim()) setRevCommentHiEdited(false);
                          }}
                          placeholder="Review comment (English) *"
                          className="w-full px-3.5 py-2 rounded-xl border border-border text-sm"
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-[11px] font-semibold text-primary">Review comment (Hindi)</label>
                          <TranslateButton
                            loading={revTranslate.translating}
                            disabled={!revCommentEn.trim()}
                            onClick={() => {
                              setRevCommentHiEdited(false);
                              revTranslate.translateNow();
                            }}
                          />
                        </div>
                        <textarea
                          rows={2}
                          value={revCommentHi}
                          onChange={(e) => {
                            setRevCommentHiEdited(true);
                            setRevCommentHi(e.target.value);
                          }}
                          placeholder="ऑटो-अनुवाद या स्वयं लिखें"
                          className="w-full px-3.5 py-2 rounded-xl border border-border text-sm font-devanagari"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <label className="inline-flex items-center gap-2 text-sm text-primary cursor-pointer">
                        <input
                          type="checkbox"
                          checked={revPermission}
                          onChange={(e) => setRevPermission(e.target.checked)}
                          className="rounded border-border text-accent"
                        />
                        <span>Customer permission granted to display photo</span>
                      </label>
                      <button
                        type="submit"
                        className="px-6 py-2 rounded-full bg-accent hover:bg-accent-hover text-white text-xs uppercase tracking-[0.12em] font-semibold"
                      >
                        Add Review
                      </button>
                    </div>
                  </form>

                  <div className="grid md:grid-cols-2 gap-4">
                    {db.reviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="bg-surface border border-border rounded-2xl p-5 shadow-card flex flex-col gap-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-0.5 text-amber-500">
                              {[1, 2, 3, 4, 5].map((n) => (
                                <Star
                                  key={n}
                                  className={`w-3.5 h-3.5 ${
                                    n <= rev.rating
                                      ? 'fill-amber-400 text-amber-400'
                                      : 'text-border'
                                  }`}
                                />
                              ))}
                            </div>
                            <h3 className="font-semibold text-primary mt-1">{rev.customer_name}</h3>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              await dataService.deleteReview(rev.id);
                              setDb((prev) =>
                                prev
                                  ? { ...prev, reviews: prev.reviews.filter((r) => r.id !== rev.id) }
                                  : prev
                              );
                              showToast('Deleted review');
                            }}
                            className="p-1.5 rounded-lg border border-border text-rose-600 hover:border-rose-300"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-sm text-primary/90">{rev.comment_en}</p>
                        {rev.customer_photo_url && (
                          <div className="flex items-center gap-3 text-xs">
                            <img
                              src={rev.customer_photo_url}
                              alt={rev.customer_name}
                              className="w-12 h-12 rounded-lg object-cover border border-border"
                            />
                            <span
                              className={`px-2 py-0.5 rounded-full font-medium ${
                                rev.permission_granted
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {rev.permission_granted
                                ? 'Photo permission granted (shown)'
                                : 'No photo permission (hidden)'}
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SHOP SETTINGS TAB */}
              {activeTab === 'settings' && settingsDraft && (
                <>
                <form
                  onSubmit={handleSaveSettings}
                  className="bg-surface border border-border rounded-2xl p-6 sm:p-8 shadow-card space-y-6 max-w-4xl"
                >
                  <h2 className="font-editorial text-2xl font-semibold text-primary">
                    Shop Settings
                  </h2>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-primary mb-1">
                        Announcement Bar (EN)
                      </label>
                      <input
                        type="text"
                        value={settingsDraft.announcement_en}
                        onChange={(e) => {
                          setSettingsDraft({ ...settingsDraft, announcement_en: e.target.value });
                          if (!e.target.value.trim()) setAnnHiEdited(false);
                        }}
                        className="w-full px-3.5 py-2 rounded-xl border border-border text-sm"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-semibold text-primary">
                          Announcement Bar (HI)
                        </label>
                        <TranslateButton
                          loading={annTranslate.translating}
                          disabled={!settingsDraft.announcement_en.trim()}
                          onClick={() => {
                            setAnnHiEdited(false);
                            annTranslate.translateNow();
                          }}
                        />
                      </div>
                      <input
                        type="text"
                        value={settingsDraft.announcement_hi}
                        onChange={(e) => {
                          setAnnHiEdited(true);
                          setSettingsDraft({ ...settingsDraft, announcement_hi: e.target.value });
                        }}
                        className="w-full px-3.5 py-2 rounded-xl border border-border text-sm font-devanagari"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-primary mb-1">
                        Store Address (EN)
                      </label>
                      <textarea
                        rows={2}
                        value={settingsDraft.address_en}
                        onChange={(e) => {
                          setSettingsDraft({ ...settingsDraft, address_en: e.target.value });
                          if (!e.target.value.trim()) setAddrHiEdited(false);
                        }}
                        className="w-full px-3.5 py-2 rounded-xl border border-border text-sm"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-semibold text-primary">
                          Store Address (HI)
                        </label>
                        <TranslateButton
                          loading={addrTranslate.translating}
                          disabled={!settingsDraft.address_en.trim()}
                          onClick={() => {
                            setAddrHiEdited(false);
                            addrTranslate.translateNow();
                          }}
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={settingsDraft.address_hi}
                        onChange={(e) => {
                          setAddrHiEdited(true);
                          setSettingsDraft({ ...settingsDraft, address_hi: e.target.value });
                        }}
                        className="w-full px-3.5 py-2 rounded-xl border border-border text-sm font-devanagari"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-primary mb-1">
                        Store Hours (EN)
                      </label>
                      <input
                        type="text"
                        value={settingsDraft.store_hours_en}
                        onChange={(e) => {
                          setSettingsDraft({ ...settingsDraft, store_hours_en: e.target.value });
                          if (!e.target.value.trim()) setHoursHiEdited(false);
                        }}
                        className="w-full px-3.5 py-2 rounded-xl border border-border text-sm"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-semibold text-primary">
                          Store Hours (HI)
                        </label>
                        <TranslateButton
                          loading={hoursTranslate.translating}
                          disabled={!settingsDraft.store_hours_en.trim()}
                          onClick={() => {
                            setHoursHiEdited(false);
                            hoursTranslate.translateNow();
                          }}
                        />
                      </div>
                      <input
                        type="text"
                        value={settingsDraft.store_hours_hi}
                        onChange={(e) => {
                          setHoursHiEdited(true);
                          setSettingsDraft({ ...settingsDraft, store_hours_hi: e.target.value });
                        }}
                        className="w-full px-3.5 py-2 rounded-xl border border-border text-sm font-devanagari"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-primary mb-1">
                        Primary Phone
                      </label>
                      <input
                        type="text"
                        value={settingsDraft.phone_primary}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, phone_primary: e.target.value })
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-border text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-primary mb-1">
                        Secondary Phone
                      </label>
                      <input
                        type="text"
                        value={settingsDraft.phone_secondary}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, phone_secondary: e.target.value })
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-border text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-primary mb-1">
                        WhatsApp Inquiry # (with 91)
                      </label>
                      <input
                        type="text"
                        value={settingsDraft.whatsapp_number}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, whatsapp_number: e.target.value })
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-border text-sm"
                      />
                    </div>
                  </div>

                  {/* First-Purchase Discount Settings */}
                  <div className="rounded-2xl border border-accent/40 bg-[#F5F1EB] p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-primary">
                          First-Purchase Discount (New Customers)
                        </h3>
                        <p className="text-xs text-muted mt-0.5">
                          Control the discount shown to first-time verified customers (until their order is marked Sold / Delivered).
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-2 cursor-pointer select-none bg-surface border border-border px-3.5 py-2 rounded-full">
                        <input
                          type="checkbox"
                          checked={settingsDraft.first_order_discount_enabled ?? true}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              first_order_discount_enabled: e.target.checked,
                            })
                          }
                          className="w-4 h-4 rounded border-border text-accent focus:ring-accent"
                        />
                        <span className="text-xs font-semibold text-primary">
                          {(settingsDraft.first_order_discount_enabled ?? true) ? 'Enabled (ON)' : 'Disabled (OFF)'}
                        </span>
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                      <div className="w-40">
                        <label className="block text-xs font-semibold text-primary mb-1">
                          Discount (%)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step={1}
                          disabled={!(settingsDraft.first_order_discount_enabled ?? true)}
                          value={settingsDraft.first_order_discount_percent ?? 10}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              first_order_discount_percent: Math.min(
                                100,
                                Math.max(0, Number(e.target.value) || 0)
                              ),
                            })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-border bg-surface text-sm font-bold text-primary disabled:opacity-50"
                        />
                      </div>
                      <div className="w-56">
                        <label className="block text-xs font-semibold text-primary mb-1">
                          Free Delivery Above (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={1}
                          value={settingsDraft.free_delivery_min_order ?? 999}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              free_delivery_min_order: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-border bg-surface text-sm font-bold text-primary"
                        />
                        <p className="text-[10px] text-muted mt-1">Set 0 to hide free delivery line</p>
                      </div>
                      <p className="text-xs text-primary/80 pt-1 sm:pt-5">
                        {(settingsDraft.first_order_discount_enabled ?? true) &&
                        (settingsDraft.first_order_discount_percent ?? 10) > 0
                          ? `New customers get ${settingsDraft.first_order_discount_percent ?? 10}% OFF • `
                          : 'First-order discount OFF • '}
                        {(settingsDraft.free_delivery_min_order ?? 999) > 0
                          ? `Free delivery above ₹${(settingsDraft.free_delivery_min_order ?? 999).toLocaleString('en-IN')}`
                          : 'Free delivery hidden'}
                      </p>
                    </div>
                  </div>

                  {/* Hero Media — Separate Desktop & Mobile */}
                  <div className="rounded-2xl border border-border bg-background/60 p-4 sm:p-5 space-y-5">
                    <div>
                      <h3 className="text-sm font-semibold text-primary">
                        Hero Banner Media (Desktop &amp; Mobile)
                      </h3>
                      <p className="text-xs text-muted mt-0.5">
                        All uploaded photos are automatically converted to fast WebP format. Mobile banner is optional — if left blank, the desktop banner is used on phones automatically.
                      </p>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-primary mb-1">
                          Desktop Hero URL <span className="font-normal text-muted">(recommended 16:9)</span>
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={settingsDraft.hero_media_url}
                            onChange={(e) =>
                              setSettingsDraft({ ...settingsDraft, hero_media_url: e.target.value })
                            }
                            className="flex-1 min-w-0 px-3.5 py-2 rounded-xl border border-border bg-surface text-sm"
                          />
                          <label className="px-3 py-2 rounded-xl border border-border bg-surface hover:border-accent text-xs font-semibold cursor-pointer shrink-0 flex items-center">
                            {heroUploading ? '...' : 'Upload'}
                            <input
                              type="file"
                              accept="image/*,video/mp4,video/webm"
                              className="hidden"
                              onChange={async (e) => {
                                const input = e.target;
                                const file = input.files?.[0];
                                if (!file) return;
                                setHeroUploading(true);
                                try {
                                  const res = await dataService.uploadMedia(file, 'hero');
                                  setSettingsDraft({
                                    ...settingsDraft,
                                    hero_media_url: res.url,
                                    hero_media_type: file.type.startsWith('video/')
                                      ? 'video'
                                      : 'image',
                                  });
                                  if (res.format === 'webp') {
                                    showToast(`Desktop hero uploaded WebP (${formatBytes(res.originalBytes)} → ${formatBytes(res.savedBytes)})`);
                                  }
                                } catch (err) {
                                  showToast(err instanceof Error ? err.message : 'Upload failed');
                                } finally {
                                  setHeroUploading(false);
                                  input.value = '';
                                }
                              }}
                            />
                          </label>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-primary mb-1">
                          Desktop Hero Type
                        </label>
                        <select
                          value={settingsDraft.hero_media_type}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              hero_media_type: e.target.value as 'image' | 'video',
                            })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-border text-sm bg-surface"
                        >
                          <option value="image">Image Banner</option>
                          <option value="video">Looping Muted Video</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4 pt-3 border-t border-border">
                      <div>
                        <label className="block text-xs font-semibold text-primary mb-1">
                          Mobile Hero URL <span className="font-normal text-muted">(optional, 4:5 or 9:16)</span>
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={settingsDraft.hero_mobile_media_url ?? ''}
                            onChange={(e) =>
                              setSettingsDraft({
                                ...settingsDraft,
                                hero_mobile_media_url: e.target.value,
                              })
                            }
                            placeholder="Leave blank to reuse Desktop hero"
                            className="flex-1 min-w-0 px-3.5 py-2 rounded-xl border border-border bg-surface text-sm"
                          />
                          <label className="px-3 py-2 rounded-xl border border-border bg-surface hover:border-accent text-xs font-semibold cursor-pointer shrink-0 flex items-center">
                            {heroMobileUploading ? '...' : 'Upload'}
                            <input
                              type="file"
                              accept="image/*,video/mp4,video/webm"
                              className="hidden"
                              onChange={async (e) => {
                                const input = e.target;
                                const file = input.files?.[0];
                                if (!file) return;
                                setHeroMobileUploading(true);
                                try {
                                  const res = await dataService.uploadMedia(file, 'hero');
                                  setSettingsDraft({
                                    ...settingsDraft,
                                    hero_mobile_media_url: res.url,
                                    hero_mobile_media_type: file.type.startsWith('video/')
                                      ? 'video'
                                      : 'image',
                                  });
                                  if (res.format === 'webp') {
                                    showToast(`Mobile hero uploaded WebP (${formatBytes(res.originalBytes)} → ${formatBytes(res.savedBytes)})`);
                                  }
                                } catch (err) {
                                  showToast(err instanceof Error ? err.message : 'Upload failed');
                                } finally {
                                  setHeroMobileUploading(false);
                                  input.value = '';
                                }
                              }}
                            />
                          </label>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-primary mb-1">
                          Mobile Hero Type
                        </label>
                        <select
                          value={settingsDraft.hero_mobile_media_type ?? 'image'}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              hero_mobile_media_type: e.target.value as 'image' | 'video',
                            })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-border text-sm bg-surface"
                        >
                          <option value="image">Image Banner</option>
                          <option value="video">Looping Muted Video</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-primary mb-1">
                        Instagram URL
                      </label>
                      <input
                        type="url"
                        value={settingsDraft.instagram_url}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, instagram_url: e.target.value })
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-border text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-primary mb-1">
                        WhatsApp Community Link
                      </label>
                      <input
                        type="url"
                        value={settingsDraft.whatsapp_community_url}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            whatsapp_community_url: e.target.value,
                          })
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-border text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-primary mb-1">
                        Google Maps Directions URL
                      </label>
                      <input
                        type="url"
                        value={settingsDraft.maps_url}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, maps_url: e.target.value })
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-border text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-primary mb-1">
                        Google Review Link
                      </label>
                      <input
                        type="url"
                        value={settingsDraft.google_review_url}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, google_review_url: e.target.value })
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-border text-sm"
                      />
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="px-7 py-3 rounded-full bg-accent hover:bg-accent-hover text-white text-xs uppercase tracking-[0.14em] font-semibold"
                    >
                      Save Store Settings
                    </button>
                  </div>
                </form>

                {/* Admin Account & Change Password Card */}
                <form
                  onSubmit={handleChangePassword}
                  className="mt-8 bg-surface border border-border rounded-2xl p-6 sm:p-8 shadow-card space-y-5 max-w-4xl"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="font-editorial text-2xl font-semibold text-primary">
                        Admin Login &amp; Change Password
                      </h2>
                      <p className="text-xs text-muted mt-1">
                        Signed in as <span className="font-semibold text-primary">{activeAdminUser}</span>. No email ID required.
                      </p>
                    </div>
                    <Lock className="w-5 h-5 text-accent shrink-0" />
                  </div>

                  {passError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                      {passError}
                    </div>
                  )}

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-primary mb-1">
                        Current Password *
                      </label>
                      <input
                        type="password"
                        required
                        value={currentAdminPass}
                        onChange={(e) => setCurrentAdminPass(e.target.value)}
                        placeholder="Enter current password"
                        className="w-full px-3.5 py-2 rounded-xl border border-border text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-primary mb-1">
                        New Username <span className="font-normal text-muted">(optional)</span>
                      </label>
                      <input
                        type="text"
                        value={newAdminUser}
                        onChange={(e) => setNewAdminUser(e.target.value)}
                        placeholder={`Keep "${activeAdminUser}"`}
                        className="w-full px-3.5 py-2 rounded-xl border border-border text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-primary mb-1">
                        New Password <span className="font-normal text-muted">(min 6 chars)</span>
                      </label>
                      <input
                        type="password"
                        value={newAdminPass}
                        onChange={(e) => setNewAdminPass(e.target.value)}
                        placeholder="Enter new password"
                        className="w-full px-3.5 py-2 rounded-xl border border-border text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-primary mb-1">
                        Confirm New Password
                      </label>
                      <input
                        type="password"
                        value={confirmAdminPass}
                        onChange={(e) => setConfirmAdminPass(e.target.value)}
                        placeholder="Re-enter new password"
                        className="w-full px-3.5 py-2 rounded-xl border border-border text-sm"
                      />
                    </div>
                  </div>

                  <div className="pt-1">
                    <button
                      type="submit"
                      disabled={passSaving}
                      className="px-7 py-3 rounded-full bg-primary hover:bg-accent disabled:opacity-60 text-white text-xs uppercase tracking-[0.14em] font-semibold transition-colors"
                    >
                      {passSaving ? 'Updating...' : 'Update Password'}
                    </button>
                  </div>
                </form>
                </>
              )}
            </>
          )
        )}
      </main>

      {/* Modals */}
      {editingArticle !== null && db && (
        <ArticleModal
          article={editingArticle === 'new' ? null : editingArticle}
          categories={db.categories}
          onClose={() => setEditingArticle(null)}
          onSave={handleSaveArticle}
        />
      )}

      {editingCategory !== null && db && (
        <CategoryModal
          category={editingCategory === 'new' ? null : editingCategory}
          nextSortOrder={db.categories.length + 1}
          onClose={() => setEditingCategory(null)}
          onSave={handleSaveCategory}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-[110] inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-primary text-white text-xs font-medium shadow-soft">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
