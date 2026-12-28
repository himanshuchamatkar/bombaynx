import fs from 'fs';
import path from 'path';
import type { LocalDatabase } from './types';
import { SEED_DATABASE } from './mock-data';

const DB_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DB_DIR, 'local-db.json');

export function readLocalDb(): LocalDatabase {
  try {
    if (!fs.existsSync(DB_PATH)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
      fs.writeFileSync(DB_PATH, JSON.stringify(SEED_DATABASE, null, 2), 'utf-8');
      return structuredClone(SEED_DATABASE);
    }
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<LocalDatabase>;
    return {
      categories: parsed.categories ?? structuredClone(SEED_DATABASE.categories),
      articles: parsed.articles ?? structuredClone(SEED_DATABASE.articles),
      gallery_items: parsed.gallery_items ?? structuredClone(SEED_DATABASE.gallery_items),
      reviews: parsed.reviews ?? structuredClone(SEED_DATABASE.reviews),
      shop_settings: {
        ...SEED_DATABASE.shop_settings,
        ...(parsed.shop_settings ?? {}),
      },
    };
  } catch (err) {
    console.error('Failed to read local DB, returning seed data:', err);
    return structuredClone(SEED_DATABASE);
  }
}

export function writeLocalDb(db: LocalDatabase): void {
  fs.mkdirSync(DB_DIR, { recursive: true });
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_PATH);
}

export function resetLocalDb(): LocalDatabase {
  const seed = structuredClone(SEED_DATABASE);
  writeLocalDb(seed);
  return seed;
}

export function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
