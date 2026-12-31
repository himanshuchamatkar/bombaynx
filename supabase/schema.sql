-- BOMBAY NX — Supabase / PostgreSQL Schema
-- Run this SQL in the Supabase SQL Editor when switching NEXT_PUBLIC_DATA_MODE=supabase

-- 1. Categories
CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name_en TEXT NOT NULL,
  name_hi TEXT NOT NULL,
  description_en TEXT,
  description_hi TEXT,
  cover_image_url TEXT,
  subcategories TEXT[] DEFAULT '{}',
  is_special_section BOOLEAN DEFAULT FALSE, -- true for Ramraj Clothing
  is_visible BOOLEAN DEFAULT TRUE,          -- toggle New Arrivals, etc.
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Articles (Digital Catalog Items)
CREATE TABLE IF NOT EXISTS articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  article_number TEXT UNIQUE NOT NULL,      -- e.g., 'CW-101', 'DN-204'
  category_id UUID REFERENCES categories(id) ON DELETE CASCADE,
  title_en TEXT NOT NULL,
  title_hi TEXT NOT NULL,
  fit_or_type TEXT,                         -- e.g., 'Baggy', 'Boxy Fit', 'Readymade Dhoti'
  sizes TEXT[],                             -- e.g., ARRAY['M','L','XL']
  quantity INT NOT NULL DEFAULT 0,
  cost_price NUMERIC(10, 2),
  price NUMERIC(10, 2),
  hide_quantity BOOLEAN DEFAULT FALSE,
  image_url TEXT NOT NULL,
  gallery_urls TEXT[] DEFAULT '{}',
  is_new_arrival BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Gallery Photos
CREATE TABLE IF NOT EXISTS gallery_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  image_url TEXT NOT NULL,
  caption_en TEXT,
  caption_hi TEXT,
  item_type TEXT CHECK (item_type IN ('store', 'product', 'lookbook')) DEFAULT 'store',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Reviews & Customer Photos
CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name TEXT NOT NULL,
  rating INT CHECK (rating BETWEEN 1 AND 5) NOT NULL,
  comment_en TEXT NOT NULL,
  comment_hi TEXT,
  customer_photo_url TEXT,
  permission_granted BOOLEAN DEFAULT FALSE,
  is_featured BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. Shop Settings (Single Row)
CREATE TABLE IF NOT EXISTS shop_settings (
  id INT PRIMARY KEY DEFAULT 1,
  announcement_en TEXT DEFAULT 'Since 1995 • Formerly Bombay Emporium',
  announcement_hi TEXT DEFAULT '1995 से • पूर्व में बॉम्बे एम्पोरियम',
  phone_primary TEXT DEFAULT '9657904700',
  phone_secondary TEXT DEFAULT '8624065950',
  address_en TEXT DEFAULT 'Bombay Nx, Bade Chowk, Main Road, Wardha, Maharashtra - 442001',
  address_hi TEXT DEFAULT 'बॉम्बे एनएक्स, बड़े चौक, मेन रोड, वर्धा, महाराष्ट्र - 442001',
  maps_url TEXT,
  google_review_url TEXT,
  instagram_url TEXT,
  instagram_handle TEXT DEFAULT '@bombaynx',
  whatsapp_community_url TEXT,
  whatsapp_number TEXT DEFAULT '919657904700',
  hero_media_url TEXT,
  hero_media_type TEXT CHECK (hero_media_type IN ('image', 'video')) DEFAULT 'image',
  hero_mobile_media_url TEXT,
  hero_mobile_media_type TEXT CHECK (hero_mobile_media_type IN ('image', 'video')) DEFAULT 'image',
  store_hours_en TEXT DEFAULT '10:30 AM – 9:30 PM (Open All Days)',
  store_hours_hi TEXT DEFAULT 'सुबह 10:30 – रात 9:30 (प्रतिदिन खुला)',
  first_order_discount_enabled BOOLEAN DEFAULT TRUE,
  first_order_discount_percent INT DEFAULT 10,
  free_delivery_min_order INT DEFAULT 999,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable Row Level Security (RLS)
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE gallery_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE shop_settings ENABLE ROW LEVEL SECURITY;

-- Public read policies
CREATE POLICY "Public read categories" ON categories FOR SELECT USING (true);
CREATE POLICY "Public read articles" ON articles FOR SELECT USING (true);
CREATE POLICY "Public read gallery" ON gallery_items FOR SELECT USING (true);
CREATE POLICY "Public read reviews" ON reviews FOR SELECT USING (true);
CREATE POLICY "Public read settings" ON shop_settings FOR SELECT USING (true);

-- Authenticated admin write policies
CREATE POLICY "Admin write categories" ON categories FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin write articles" ON articles FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin write gallery" ON gallery_items FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin write reviews" ON reviews FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin write settings" ON shop_settings FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Explicit schema & table grants (required on newer Supabase projects)
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON public.categories, public.articles, public.gallery_items, public.reviews, public.shop_settings TO anon;
GRANT ALL ON public.categories, public.articles, public.gallery_items, public.reviews, public.shop_settings TO authenticated, service_role;

-- 6. Admin Credentials (Server-Only — NO anon/public access)
CREATE TABLE IF NOT EXISTS admin_config (
  id INT PRIMARY KEY DEFAULT 1,
  username TEXT NOT NULL DEFAULT 'admin',
  password_hash TEXT NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE admin_config ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_config FROM anon, authenticated;
GRANT ALL ON public.admin_config TO service_role;

-- Migration helper for existing databases:
ALTER TABLE categories ADD COLUMN IF NOT EXISTS subcategories TEXT[] DEFAULT '{}';
ALTER TABLE articles ADD COLUMN IF NOT EXISTS gallery_urls TEXT[] DEFAULT '{}';
ALTER TABLE articles ADD COLUMN IF NOT EXISTS cost_price NUMERIC(10, 2);
ALTER TABLE articles ADD COLUMN IF NOT EXISTS price NUMERIC(10, 2);
ALTER TABLE articles ADD COLUMN IF NOT EXISTS hide_quantity BOOLEAN DEFAULT FALSE;
ALTER TABLE customer_inquiries ADD COLUMN IF NOT EXISTS cost_price NUMERIC(10, 2);
ALTER TABLE customer_inquiries ADD COLUMN IF NOT EXISTS sale_price NUMERIC(10, 2);
ALTER TABLE customer_inquiries ADD COLUMN IF NOT EXISTS profit NUMERIC(10, 2);
ALTER TABLE customer_inquiries ADD COLUMN IF NOT EXISTS sold_at TIMESTAMPTZ;
ALTER TABLE shop_settings ADD COLUMN IF NOT EXISTS first_order_discount_enabled BOOLEAN DEFAULT TRUE;
ALTER TABLE shop_settings ADD COLUMN IF NOT EXISTS first_order_discount_percent INT DEFAULT 10;
ALTER TABLE shop_settings ADD COLUMN IF NOT EXISTS free_delivery_min_order INT DEFAULT 999;

-- 7. Customer Inquiries & First-Order 10% Eligibility (Server-Only — NO anon access)
CREATE TABLE IF NOT EXISTS customer_inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id TEXT,
  article_number TEXT NOT NULL,
  article_title TEXT NOT NULL,
  article_price NUMERIC(10, 2),
  cost_price NUMERIC(10, 2),
  sale_price NUMERIC(10, 2),
  profit NUMERIC(10, 2),
  size TEXT,
  customer_name TEXT NOT NULL,
  address TEXT NOT NULL,
  pincode TEXT NOT NULL,
  email TEXT NOT NULL,
  is_new_customer BOOLEAN DEFAULT TRUE,
  discount_percent INT DEFAULT 0,
  is_sold BOOLEAN DEFAULT FALSE,
  sold_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_customer_inquiries_email ON customer_inquiries (lower(email));
ALTER TABLE customer_inquiries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.customer_inquiries FROM anon, authenticated;
GRANT ALL ON public.customer_inquiries TO service_role;

-- 8. UGC Shoppable Videos (Google Drive share links or direct MP4/Cloudinary URLs)
CREATE TABLE IF NOT EXISTS ugc_videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_url TEXT NOT NULL,
  title_en TEXT,
  title_hi TEXT,
  article_id TEXT,
  article_number TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE ugc_videos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read ugc_videos" ON ugc_videos FOR SELECT USING (true);
CREATE POLICY "Admin write ugc_videos" ON ugc_videos FOR ALL TO authenticated USING (true) WITH CHECK (true);
GRANT SELECT ON public.ugc_videos TO anon;
GRANT ALL ON public.ugc_videos TO authenticated, service_role;
