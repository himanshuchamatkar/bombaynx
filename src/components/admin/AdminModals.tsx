'use client';

import React, { useState } from 'react';
import { X, Upload, Loader2, Plus, Star } from 'lucide-react';
import type { Article, Category } from '@/lib/types';
import { dataService } from '@/lib/data-service';
import { DEFAULT_SUBCATEGORIES } from '@/lib/subcategories';
import { formatBytes, TranslateButton, useAutoTranslate } from './HindiTranslateButton';

interface ArticleModalProps {
  article?: Article | null;
  categories: Category[];
  onClose: () => void;
  onSave: (payload: Omit<Article, 'id'>, existingId?: string) => Promise<void>;
}

export function ArticleModal({ article, categories, onClose, onSave }: ArticleModalProps) {
  const [articleNumber, setArticleNumber] = useState(article?.article_number ?? '');
  const [categoryId, setCategoryId] = useState(article?.category_id ?? categories[0]?.id ?? '');
  const [titleEn, setTitleEn] = useState(article?.title_en ?? '');
  const [titleHi, setTitleHi] = useState(article?.title_hi ?? '');
  const [titleHiEdited, setTitleHiEdited] = useState(Boolean(article?.title_hi));
  const [fitOrType, setFitOrType] = useState(article?.fit_or_type ?? '');
  const [sizesStr, setSizesStr] = useState(article?.sizes?.join(', ') ?? 'M, L, XL');
  const [quantity, setQuantity] = useState(article?.quantity ?? 10);
  const [costPriceStr, setCostPriceStr] = useState(
    article?.cost_price !== null && article?.cost_price !== undefined
      ? String(article.cost_price)
      : ''
  );
  const [priceStr, setPriceStr] = useState(
    article?.price !== null && article?.price !== undefined ? String(article.price) : ''
  );
  const [hideQuantity, setHideQuantity] = useState(Boolean(article?.hide_quantity));
  const [imageUrl, setImageUrl] = useState(article?.image_url ?? '/images/cat-formal-casual.webp');
  const [galleryUrls, setGalleryUrls] = useState<string[]>(article?.gallery_urls ?? []);
  const [extraUrlDraft, setExtraUrlDraft] = useState('');
  const [extraUploading, setExtraUploading] = useState(false);
  const [uploadNote, setUploadNote] = useState('');
  const [isNewArrival, setIsNewArrival] = useState(article?.is_new_arrival ?? false);
  const [isActive, setIsActive] = useState(article?.is_active ?? true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const { translating: titleTranslating, translateNow: translateTitle } = useAutoTranslate({
    sourceText: titleEn,
    hindiValue: titleHi,
    setHindiValue: setTitleHi,
    manuallyEdited: titleHiEdited,
  });

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    setUploadNote('');
    try {
      const res = await dataService.uploadMedia(file, 'catalog');
      setImageUrl(res.url);
      if (res.format === 'webp') {
        setUploadNote(`Uploaded WebP • ${formatBytes(res.originalBytes)} → ${formatBytes(res.savedBytes)}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      input.value = '';
    }
  };

  const handleExtraFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const files = Array.from(input.files ?? []);
    if (files.length === 0) return;
    setExtraUploading(true);
    setError('');
    setUploadNote('');
    try {
      const uploaded: string[] = [];
      let totalOrig = 0;
      let totalSaved = 0;
      for (const file of files) {
        const res = await dataService.uploadMedia(file, 'catalog');
        uploaded.push(res.url);
        totalOrig += res.originalBytes;
        totalSaved += res.savedBytes;
      }
      setGalleryUrls((prev) => [...new Set([...prev, ...uploaded])]);
      setUploadNote(
        `Added ${uploaded.length} photo${uploaded.length > 1 ? 's' : ''} (${formatBytes(totalOrig)} → ${formatBytes(totalSaved)} WebP)`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Multi-photo upload failed');
    } finally {
      setExtraUploading(false);
      input.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!articleNumber.trim() || !titleEn.trim() || !categoryId) {
      setError('Article number, category, and English title are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave(
        {
          article_number: articleNumber.trim().toUpperCase(),
          category_id: categoryId,
          title_en: titleEn.trim(),
          title_hi: titleHi.trim() || titleEn.trim(),
          fit_or_type: fitOrType.trim(),
          sizes: sizesStr
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          quantity: Math.max(0, Number(quantity) || 0),
          cost_price:
            costPriceStr.trim() !== '' && Number(costPriceStr) >= 0
              ? Number(costPriceStr)
              : null,
          price:
            priceStr.trim() !== '' && Number(priceStr) >= 0
              ? Number(priceStr)
              : null,
          hide_quantity: hideQuantity,
          image_url: imageUrl.trim() || '/images/cat-formal-casual.webp',
          gallery_urls: galleryUrls.filter((u) => u && u !== imageUrl.trim()),
          is_new_arrival: isNewArrival,
          is_active: isActive,
        },
        article?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save article');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-surface border border-border rounded-2xl shadow-soft w-full max-w-xl my-8 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h3 className="font-editorial text-xl font-semibold text-primary">
            {article ? `Edit Article #${article.article_number}` : 'Add New Article'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-background flex items-center justify-center text-muted"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-primary mb-1">
                Article Number *
              </label>
              <input
                type="text"
                required
                value={articleNumber}
                onChange={(e) => setArticleNumber(e.target.value)}
                placeholder="e.g. DN-405"
                className="w-full px-3.5 py-2 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-primary mb-1">Category *</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-border text-sm bg-surface focus:outline-none focus:ring-2 focus:ring-accent/30"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name_en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-primary mb-1">Title (English) *</label>
              <input
                type="text"
                required
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                placeholder="e.g. Baggy Indigo Denim"
                className="w-full px-3.5 py-2 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-primary">Title (Hindi)</label>
                <TranslateButton
                  loading={titleTranslating}
                  disabled={!titleEn.trim()}
                  onClick={() => {
                    setTitleHiEdited(false);
                    translateTitle();
                  }}
                />
              </div>
              <input
                type="text"
                value={titleHi}
                onChange={(e) => {
                  setTitleHiEdited(true);
                  setTitleHi(e.target.value);
                }}
                placeholder="ऑटो-अनुवाद या स्वयं लिखें"
                className="w-full px-3.5 py-2 rounded-xl border border-border text-sm font-devanagari focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-primary mb-1">
                Subcategory / Fit
              </label>
              <input
                type="text"
                value={fitOrType}
                onChange={(e) => setFitOrType(e.target.value)}
                placeholder="e.g. Casual Shirts (H/S, F/S) or Baggy Fit"
                className="w-full px-3.5 py-2 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
              {(() => {
                const selectedCat = categories.find((c) => c.id === categoryId);
                const opts =
                  (selectedCat?.subcategories && selectedCat.subcategories.length > 0
                    ? selectedCat.subcategories
                    : selectedCat
                    ? DEFAULT_SUBCATEGORIES[selectedCat.slug] ?? []
                    : []);
                if (opts.length === 0) return null;
                return (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {opts.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setFitOrType(opt)}
                        className={`px-2.5 py-1 rounded-full border text-[11px] font-medium transition-colors ${
                          fitOrType === opt
                            ? 'border-accent bg-accent text-white'
                            : 'border-border bg-background text-primary hover:border-accent'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                );
              })()}
            </div>
            <div>
              <label className="block text-xs font-semibold text-primary mb-1">Sizes (comma)</label>
              <input
                type="text"
                value={sizesStr}
                onChange={(e) => setSizesStr(e.target.value)}
                placeholder="M, L, XL"
                className="w-full px-3.5 py-2 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-primary mb-1">Stock Qty</label>
              <input
                type="number"
                min={0}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-primary mb-1">
                Actual / Cost Price (₹) <span className="font-normal text-muted">(private)</span>
              </label>
              <input
                type="number"
                min={0}
                step="1"
                value={costPriceStr}
                onChange={(e) => setCostPriceStr(e.target.value)}
                placeholder="e.g. 800"
                className="w-full px-3.5 py-2 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
            </div>
            <div className="sm:col-span-3">
              <div className="flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[160px]">
                  <label className="block text-xs font-semibold text-primary mb-1">
                    Selling Price (₹) <span className="font-normal text-muted">(shown on website)</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="1"
                    value={priceStr}
                    onChange={(e) => setPriceStr(e.target.value)}
                    placeholder="e.g. 1299"
                    className="w-full px-3.5 py-2 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
                  />
                </div>
                {costPriceStr.trim() !== '' && priceStr.trim() !== '' && (
                  <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700">
                    Profit: ₹{(Number(priceStr) - Number(costPriceStr)).toLocaleString('en-IN')}{' '}
                    {Number(priceStr) > 0
                      ? `(${Math.round(((Number(priceStr) - Number(costPriceStr)) / Number(priceStr)) * 100)}%)`
                      : ''}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-primary mb-1">
              Primary Cover Photo <span className="font-normal text-muted">(auto-converts to WebP)</span>
            </label>
            <div className="flex items-center gap-3">
              <img
                src={imageUrl || '/images/cat-formal-casual.webp'}
                alt="Preview"
                className="w-16 h-20 rounded-lg object-cover object-top border border-border bg-background shrink-0"
              />
              <div className="flex-1 space-y-2">
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="/images/... or https://..."
                  className="w-full px-3 py-1.5 rounded-lg border border-border text-xs focus:outline-none focus:ring-2 focus:ring-accent/30"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border hover:border-accent text-xs font-medium text-primary cursor-pointer">
                    {uploading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5 text-accent" />
                    )}
                    <span>{uploading ? 'Uploading...' : 'Upload Cover'}</span>
                    <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
                  </label>
                  {uploadNote && (
                    <span className="text-[11px] text-emerald-700 font-medium">{uploadNote}</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Optional Additional Photos (Multi-Upload) */}
          <div className="p-3.5 rounded-xl border border-border bg-background/60 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-primary">
                  Additional Photos <span className="font-normal text-muted">(optional)</span>
                </p>
                <p className="text-[10px] text-muted">
                  Show back view, fabric close-up, collar or fit angles.
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-surface hover:border-accent text-xs font-semibold text-primary cursor-pointer shrink-0">
                {extraUploading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Plus className="w-3.5 h-3.5 text-accent" />
                )}
                <span>{extraUploading ? 'Uploading...' : 'Add Multiple Photos'}</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleExtraFiles}
                  className="hidden"
                />
              </label>
            </div>

            {galleryUrls.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                {galleryUrls.map((url, idx) => (
                  <div
                    key={url + idx}
                    className="relative group rounded-lg overflow-hidden border border-border bg-surface aspect-[4/5]"
                  >
                    <img src={url} alt={`Extra ${idx + 1}`} className="w-full h-full object-cover object-top" />
                    <button
                      type="button"
                      onClick={() =>
                        setGalleryUrls((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove photo"
                      className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 hover:bg-rose-600 text-white flex items-center justify-center transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const prevCover = imageUrl;
                        setImageUrl(url);
                        setGalleryUrls((prev) => {
                          const rest = prev.filter((_, i) => i !== idx);
                          return prevCover && prevCover !== url ? [prevCover, ...rest] : rest;
                        });
                      }}
                      title="Make primary cover photo"
                      className="absolute bottom-1 inset-x-1 py-0.5 rounded bg-black/65 hover:bg-accent text-white text-[9px] font-semibold inline-flex items-center justify-center gap-0.5 transition-colors"
                    >
                      <Star className="w-2.5 h-2.5" />
                      <span>Set Cover</span>
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <input
                type="text"
                value={extraUrlDraft}
                onChange={(e) => setExtraUrlDraft(e.target.value)}
                placeholder="Or paste extra image URL..."
                className="flex-1 px-3 py-1.5 rounded-lg border border-border bg-surface text-xs focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
              <button
                type="button"
                onClick={() => {
                  const clean = extraUrlDraft.trim();
                  if (!clean) return;
                  setGalleryUrls((prev) => [...new Set([...prev, clean])]);
                  setExtraUrlDraft('');
                }}
                className="px-3 py-1.5 rounded-lg border border-border bg-surface hover:border-accent text-xs font-semibold text-primary shrink-0"
              >
                + Add
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-sm text-primary cursor-pointer">
              <input
                type="checkbox"
                checked={isNewArrival}
                onChange={(e) => setIsNewArrival(e.target.checked)}
                className="rounded border-border text-accent focus:ring-accent"
              />
              <span>Mark as New Arrival</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-primary cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded border-border text-accent focus:ring-accent"
              />
              <span>Visible in Catalog</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-primary cursor-pointer">
              <input
                type="checkbox"
                checked={hideQuantity}
                onChange={(e) => setHideQuantity(e.target.checked)}
                className="rounded border-border text-accent focus:ring-accent"
              />
              <span>Hide stock status &amp; quantity on website</span>
            </label>
          </div>

          <div className="pt-4 border-t border-border flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full border border-border text-xs font-semibold text-muted hover:text-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading || extraUploading}
              className="px-6 py-2 rounded-full bg-accent hover:bg-accent-hover disabled:opacity-60 text-white text-xs uppercase tracking-[0.12em] font-semibold"
            >
              {saving ? 'Saving...' : 'Save Article'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface CategoryModalProps {
  category?: Category | null;
  nextSortOrder: number;
  onClose: () => void;
  onSave: (payload: Omit<Category, 'id'>, existingId?: string) => Promise<void>;
}

export function CategoryModal({ category, nextSortOrder, onClose, onSave }: CategoryModalProps) {
  const [nameEn, setNameEn] = useState(category?.name_en ?? '');
  const [nameHi, setNameHi] = useState(category?.name_hi ?? '');
  const [nameHiEdited, setNameHiEdited] = useState(Boolean(category?.name_hi));
  const [slug, setSlug] = useState(category?.slug ?? '');
  const [descEn, setDescEn] = useState(category?.description_en ?? '');
  const [descHi, setDescHi] = useState(category?.description_hi ?? '');
  const [descHiEdited, setDescHiEdited] = useState(Boolean(category?.description_hi));
  const initialSubs =
    category?.subcategories && category.subcategories.length > 0
      ? category.subcategories
      : category?.slug
      ? DEFAULT_SUBCATEGORIES[category.slug] ?? []
      : [];
  const [subcategoriesStr, setSubcategoriesStr] = useState(initialSubs.join(' | '));
  const [coverUrl, setCoverUrl] = useState(category?.cover_image_url ?? '/images/cat-formal-casual.webp');
  const [uploadNote, setUploadNote] = useState('');
  const [isVisible, setIsVisible] = useState(category?.is_visible ?? true);
  const [isSpecial, setIsSpecial] = useState(category?.is_special_section ?? false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const { translating: nameTranslating, translateNow: translateName } = useAutoTranslate({
    sourceText: nameEn,
    hindiValue: nameHi,
    setHindiValue: setNameHi,
    manuallyEdited: nameHiEdited,
  });

  const { translating: descTranslating, translateNow: translateDesc } = useAutoTranslate({
    sourceText: descEn,
    hindiValue: descHi,
    setHindiValue: setDescHi,
    manuallyEdited: descHiEdited,
  });

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadNote('');
    setError('');
    try {
      const res = await dataService.uploadMedia(file, 'catalog');
      setCoverUrl(res.url);
      if (res.format === 'webp') {
        setUploadNote(`WebP • ${formatBytes(res.originalBytes)} → ${formatBytes(res.savedBytes)}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      input.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalSlug = (slug || nameEn).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (!nameEn.trim() || !finalSlug) {
      setError('Category name is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave(
        {
          slug: finalSlug,
          name_en: nameEn.trim(),
          name_hi: nameHi.trim() || nameEn.trim(),
          description_en: descEn.trim(),
          description_hi: descHi.trim(),
          cover_image_url: coverUrl.trim() || '/images/cat-formal-casual.webp',
          subcategories: subcategoriesStr
            .split('|')
            .map((s) => s.trim())
            .filter(Boolean),
          is_visible: isVisible,
          is_special_section: isSpecial,
          sort_order: category?.sort_order ?? nextSortOrder,
        },
        category?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save category');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-surface border border-border rounded-2xl shadow-soft w-full max-w-lg my-8 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h3 className="font-editorial text-xl font-semibold text-primary">
            {category ? `Edit ${category.name_en}` : 'Add New Category'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-background flex items-center justify-center text-muted"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-primary mb-1">Name (English) *</label>
              <input
                type="text"
                required
                value={nameEn}
                onChange={(e) => {
                  setNameEn(e.target.value);
                  if (!category) {
                    setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
                  }
                }}
                className="w-full px-3.5 py-2 rounded-xl border border-border text-sm"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-primary">Name (Hindi)</label>
                <TranslateButton
                  loading={nameTranslating}
                  disabled={!nameEn.trim()}
                  onClick={() => {
                    setNameHiEdited(false);
                    translateName();
                  }}
                />
              </div>
              <input
                type="text"
                value={nameHi}
                onChange={(e) => {
                  setNameHiEdited(true);
                  setNameHi(e.target.value);
                }}
                placeholder="ऑटो-अनुवाद या स्वयं लिखें"
                className="w-full px-3.5 py-2 rounded-xl border border-border text-sm font-devanagari"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-primary mb-1">URL Slug</label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="casual-wear"
              className="w-full px-3.5 py-2 rounded-xl border border-border text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-primary mb-1">Description (English)</label>
            <textarea
              rows={2}
              value={descEn}
              onChange={(e) => setDescEn(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-border text-sm"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-primary">Description (Hindi)</label>
              <TranslateButton
                loading={descTranslating}
                disabled={!descEn.trim()}
                onClick={() => {
                  setDescHiEdited(false);
                  translateDesc();
                }}
              />
            </div>
            <textarea
              rows={2}
              value={descHi}
              onChange={(e) => {
                setDescHiEdited(true);
                setDescHi(e.target.value);
              }}
              placeholder="ऑटो-अनुवाद या स्वयं लिखें"
              className="w-full px-3.5 py-2 rounded-xl border border-border text-sm font-devanagari"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-primary mb-1">
              Subcategories <span className="font-normal text-muted">(separate with | )</span>
            </label>
            <textarea
              rows={2}
              value={subcategoriesStr}
              onChange={(e) => setSubcategoriesStr(e.target.value)}
              placeholder="Casual Shirts (H/S, F/S) | Polo T-Shirts (H/S, F/S) | Oversized T-Shirts"
              className="w-full px-3.5 py-2 rounded-xl border border-border text-sm"
            />
            <p className="text-[10px] text-muted mt-1">
              Use <code className="text-primary">|</code> so commas inside brackets like <code className="text-primary">(H/S, F/S)</code> stay together.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-primary mb-1">
              Cover Image <span className="font-normal text-muted">(auto-converts to WebP)</span>
            </label>
            <div className="flex items-center gap-3">
              <img
                src={coverUrl}
                alt="Cover preview"
                className="w-16 h-12 rounded-lg object-cover object-top border border-border shrink-0"
              />
              <input
                type="text"
                value={coverUrl}
                onChange={(e) => setCoverUrl(e.target.value)}
                className="flex-1 px-3 py-1.5 rounded-lg border border-border text-xs"
              />
              <label className="px-3 py-1.5 rounded-lg border border-border hover:border-accent text-xs font-medium cursor-pointer shrink-0">
                {uploading ? '...' : 'Upload'}
                <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
              </label>
            </div>
            {uploadNote && (
              <p className="text-[11px] text-emerald-700 font-medium mt-1">{uploadNote}</p>
            )}
          </div>

          <div className="flex flex-wrap gap-6">
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={isVisible}
                onChange={(e) => setIsVisible(e.target.checked)}
                className="rounded border-border text-accent"
              />
              <span>Visible on Storefront</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={isSpecial}
                onChange={(e) => setIsSpecial(e.target.checked)}
                className="rounded border-border text-accent"
              />
              <span>Special Banner (e.g. Ramraj)</span>
            </label>
          </div>

          <div className="pt-4 border-t border-border flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full border border-border text-xs font-semibold text-muted"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="px-6 py-2 rounded-full bg-accent hover:bg-accent-hover text-white text-xs uppercase tracking-[0.12em] font-semibold"
            >
              {saving ? 'Saving...' : 'Save Category'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
