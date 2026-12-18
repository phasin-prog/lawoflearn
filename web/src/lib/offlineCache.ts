import type { Catalog } from '../types';

/** ชื่อ Cache Storage เดียวกับ runtimeCaching ใน vite.config.ts */
export const DB_CACHE_NAME = 'static-law-db-v3';

export interface OfflineCacheProgress {
  done: number;
  total: number;
  failed: string[];
}

/** รายการไฟล์ JSON ทั้งหมดที่แอปใช้ (ตัวบท ผัง ฎีกา คดี คลังเขียนตอบ ฯลฯ) */
export function listDatabaseFiles(catalog: Catalog): string[] {
  const files = new Set<string>([
    'catalog.json',
    'search-docs.json',
    'phrases.json',
    'writing-kit.json',
    'families.json',
    'new-laws.json',
    'section-guides.json',
    'cases/index.json',
    'cases/by-section.json',
    'dekas/index.json',
    'dekas/by-section.json'
  ]);
  for (const c of catalog.codes) files.add(`hierarchy/${c.code}.json`);
  for (const shards of Object.values(catalog.shardManifest)) {
    for (const shard of shards) files.add(`laws/${shard}.json`);
  }
  return [...files];
}

/**
 * ดึงไฟล์ฐานข้อมูลทั้งหมดเข้าสู่ Cache Storage ล่วงหน้า เพื่อให้เปิดใช้ทุกหน้าแบบออฟไลน์ได้
 * หลังเข้าใช้งานออนไลน์เพียงครั้งเดียว (ไม่พึ่ง Backend · เก็บในเครื่องผู้ใช้เท่านั้น)
 */
export async function warmOfflineCache(
  catalog: Catalog,
  onProgress?: (progress: OfflineCacheProgress) => void
): Promise<OfflineCacheProgress> {
  const files = listDatabaseFiles(catalog);
  const failed: string[] = [];
  const cache =
    typeof caches !== 'undefined' ? await caches.open(DB_CACHE_NAME) : null;
  let done = 0;

  for (const rel of files) {
    const url = new URL(`db/${rel}`, document.baseURI).href;
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      if (cache) await cache.put(url, res.clone());
      else await res.arrayBuffer();
    } catch {
      failed.push(rel);
    }
    done += 1;
    onProgress?.({ done, total: files.length, failed: [...failed] });
  }

  return { done, total: files.length, failed };
}

/** นับจำนวนไฟล์ฐานข้อมูลที่ถูกเก็บไว้ในเครื่องแล้ว (ใช้แสดงสถานะเบื้องต้น) */
export async function countCachedDatabaseFiles(catalog: Catalog): Promise<number> {
  if (typeof caches === 'undefined') return 0;
  try {
    const cache = await caches.open(DB_CACHE_NAME);
    const wanted = new Set(
      listDatabaseFiles(catalog).map((rel) => new URL(`db/${rel}`, document.baseURI).href)
    );
    const keys = await cache.keys();
    let count = 0;
    for (const req of keys) {
      if (wanted.has(req.url)) count += 1;
    }
    return count;
  } catch {
    return 0;
  }
}
