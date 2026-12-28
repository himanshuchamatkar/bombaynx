import type { Article, Category } from './types';

/**
 * Default subcategories keyed by category slug.
 * Used as fallback until custom subcategories are saved in Supabase / Admin.
 */
export const DEFAULT_SUBCATEGORIES: Record<string, string[]> = {
  'casual-wear': [
    'Casual Shirts (H/S, F/S)',
    'Polo T-Shirts (H/S, F/S)',
    'Oversized T-Shirts',
    'T-Shirts (H/S, F/S)',
    'Jeans (Slim Fit, Straight Fit, Baggy Fit)',
  ],
  'formal-wear': [
    'Shirts (H/S, F/S)',
    'Trousers (Formal / Semi Formal)',
  ],
  'lounge-wear': [
    'Bottoms',
  ],
  'denim-collection': [
    'Regular Fit',
    'Straight Fit',
    'Baggy Fit',
    'Bootcut Fit',
    'Denim Shirts & Jackets',
  ],
  streetwear: [
    'Oversized Tees',
    'Boxy Fit Shirts',
    'Boxy Fit T-Shirts',
  ],
  'ethnic-wear': [
    'Kurtas',
    'Modi Jackets',
    'Ethnic Sets',
  ],
  'ramraj-clothing': [
    'Cotton Shirts',
    'Polos',
    'Readymade Dhotis',
    'Regular Dhotis',
    'Vests',
  ],
};

/**
 * Returns the ordered subcategory list for a category:
 * 1) Admin-configured `category.subcategories` if non-empty
 * 2) Default preset for that slug if available
 * 3) Distinct `fit_or_type` values found across articles in that category
 */
export function getCategorySubcategories(
  category: Category,
  articlesInCategory: Article[]
): string[] {
  const configured = (category.subcategories ?? []).map((s) => s.trim()).filter(Boolean);
  if (configured.length > 0) return configured;

  const preset = DEFAULT_SUBCATEGORIES[category.slug];
  if (preset && preset.length > 0) return preset;

  const derived = new Set<string>();
  for (const a of articlesInCategory) {
    if (a.fit_or_type?.trim()) derived.add(a.fit_or_type.trim());
  }
  return [...derived];
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter((w) => w.length >= 3 && !['fit', 'wear', 'and', 'for', 'the', 'semi'].includes(w));
}

/**
 * Smart subcategory match:
 * - Exact case-insensitive match against `fit_or_type`
 * - Substring match against `fit_or_type` or title
 * - Keyword match (e.g. "Polo T-Shirts (H/S, F/S)" matches articles tagged "Polo",
 *   "Jeans (Slim Fit, Straight Fit, Baggy Fit)" matches "Baggy Fit Denim",
 *   "Bottoms" matches "Jogger" / "Track Lower" / "Bottom")
 */
export function articleMatchesSubcategory(article: Article, subcategory: string): boolean {
  const sub = subcategory.trim().toLowerCase();
  if (!sub) return true;

  const fit = (article.fit_or_type || '').toLowerCase();
  const title = `${article.title_en} ${article.title_hi}`.toLowerCase();
  const haystack = `${fit} ${title}`;

  // Strip parenthetical options for base label matching e.g. "Casual Shirts (H/S, F/S)" -> "casual shirts"
  const baseLabel = sub.replace(/\([^)]*\)/g, '').trim();

  if (fit === sub || fit === baseLabel) return true;
  if (baseLabel && (fit.includes(baseLabel) || title.includes(baseLabel))) return true;

  // Handle common menswear synonyms so seeded/existing items filter cleanly
  if (baseLabel === 'bottoms') {
    return /bottom|jogger|lower|track|pyjama|short|pant|trouser/.test(haystack);
  }
  if (baseLabel === 'jeans') {
    return /jean|denim/.test(haystack);
  }
  if (baseLabel === 'polo t shirts' || baseLabel === 'polos') {
    return /polo/.test(haystack);
  }
  if (baseLabel === 'oversized t shirts' || baseLabel === 'oversized tees') {
    return /oversiz/.test(haystack);
  }
  if (baseLabel === 't shirts' || baseLabel === 'tshirts') {
    return /\bt-?shirt|\btee\b/.test(haystack) && !/oversiz|polo/.test(haystack);
  }
  if (baseLabel === 'casual shirts' || baseLabel === 'shirts') {
    return /shirt/.test(haystack) && !/t-?shirt|oversiz|polo/.test(haystack);
  }
  if (baseLabel === 'trousers') {
    return /trouser|pant|chino/.test(haystack);
  }

  // General keyword fallback (excluding bare generic words)
  const tokens = tokenize(baseLabel);
  if (tokens.length > 0) {
    return tokens.every((tok) => {
      const stem = tok.endsWith('s') && tok.length > 4 ? tok.slice(0, -1) : tok;
      return haystack.includes(stem);
    });
  }
  return false;
}
