export type Locale = 'en' | 'hi';

export interface Category {
  id: string;
  slug: string;
  name_en: string;
  name_hi: string;
  description_en: string;
  description_hi: string;
  cover_image_url: string;
  subcategories?: string[];
  is_special_section: boolean;
  is_visible: boolean;
  sort_order: number;
  created_at?: string;
}

export interface Article {
  id: string;
  article_number: string;
  category_id: string;
  title_en: string;
  title_hi: string;
  fit_or_type: string;
  sizes: string[];
  quantity: number;
  cost_price?: number | null;
  price?: number | null;
  hide_quantity?: boolean;
  image_url: string;
  gallery_urls?: string[];
  is_new_arrival: boolean;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export type GalleryItemType = 'store' | 'product' | 'lookbook';

export interface GalleryItem {
  id: string;
  image_url: string;
  caption_en: string;
  caption_hi: string;
  item_type: GalleryItemType;
  created_at?: string;
}

export interface Review {
  id: string;
  customer_name: string;
  rating: number;
  comment_en: string;
  comment_hi: string;
  customer_photo_url?: string | null;
  permission_granted: boolean;
  is_featured: boolean;
  created_at?: string;
}

export interface ShopSettings {
  id: number;
  announcement_en: string;
  announcement_hi: string;
  phone_primary: string;
  phone_secondary: string;
  address_en: string;
  address_hi: string;
  maps_url: string;
  google_review_url: string;
  instagram_url: string;
  instagram_handle: string;
  whatsapp_community_url: string;
  whatsapp_number: string;
  hero_media_url: string;
  hero_media_type: 'image' | 'video';
  hero_mobile_media_url?: string;
  hero_mobile_media_type?: 'image' | 'video';
  store_hours_en: string;
  store_hours_hi: string;
  first_order_discount_enabled?: boolean;
  first_order_discount_percent?: number;
  free_delivery_min_order?: number;
  updated_at?: string;
}

export interface CustomerInquiry {
  id: string;
  article_id?: string | null;
  article_number: string;
  article_title: string;
  article_price?: number | null;
  cost_price?: number | null;
  sale_price?: number | null;
  profit?: number | null;
  size?: string | null;
  customer_name: string;
  address: string;
  pincode: string;
  email: string;
  is_new_customer: boolean;
  discount_percent: number;
  is_sold: boolean;
  sold_at?: string | null;
  created_at?: string;
}

export interface UgcVideo {
  id: string;
  video_url: string;
  title_en?: string;
  title_hi?: string;
  article_id?: string | null;
  article_number?: string | null;
  is_active: boolean;
  sort_order: number;
  created_at?: string;
}

export interface LocalDatabase {
  categories: Category[];
  articles: Article[];
  gallery_items: GalleryItem[];
  reviews: Review[];
  shop_settings: ShopSettings;
  ugc_videos?: UgcVideo[];
}

export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';

export function getStockStatus(quantity: number): StockStatus {
  if (quantity <= 0) return 'out_of_stock';
  if (quantity <= 5) return 'low_stock';
  return 'in_stock';
}
