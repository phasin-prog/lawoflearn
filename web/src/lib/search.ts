import MiniSearch from 'minisearch';
import type { SearchDoc } from '../types';

const THAI_DIGITS = '๐๑๒๓๔๕๖๗๘๙';
const ARABIC_DIGITS = '0123456789';

export function normalizeDigits(str: string): string {
  return str.replace(/[๐-๙]/g, (ch) => {
    const idx = THAI_DIGITS.indexOf(ch);
    return idx >= 0 ? ARABIC_DIGITS[idx] : ch;
  });
}

const segmenter =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl
    ? new Intl.Segmenter('th', { granularity: 'word' })
    : null;

function tokenizeThai(text: string): string[] {
  const norm = normalizeDigits(text).toLowerCase();
  if (!segmenter) {
    return norm.split(/[\s,.;:()\[\]\/\-]+/).filter(Boolean);
  }
  const tokens: string[] = [];
  for (const seg of segmenter.segment(norm)) {
    if (seg.isWordLike) {
      tokens.push(seg.segment);
    }
  }
  return tokens;
}

let searchIndex: MiniSearch<SearchDoc> | null = null;
let searchIndexKey = '';

function createIndex(): MiniSearch<SearchDoc> {
  return new MiniSearch<SearchDoc>({
    fields: ['sec', 'secTh', 'snippet', 'code'],
    storeFields: ['id', 'code', 'sec', 'secTh', 'shard', 'snippet', 'courses', 'caseCount'],
    tokenize: tokenizeThai,
    searchOptions: {
      prefix: true,
      fuzzy: 0.15,
      boost: { sec: 4, secTh: 4, snippet: 1 }
    }
  });
}

function getSearchIndex(docs: SearchDoc[]): MiniSearch<SearchDoc> | null {
  // อย่า cache index ว่าง: ถ้าผู้ใช้พิมพ์ค้นหาก่อน search-docs.json โหลดเสร็จ
  // (เช่น QuickJumpModal) จะทำให้ค้นตัวบทไม่เจอตลอดทั้งเซสชัน
  if (docs.length === 0) return null;
  const key = `${docs.length}:${docs[0]?.id ?? ''}:${docs[docs.length - 1]?.id ?? ''}`;
  if (searchIndex && searchIndexKey === key) return searchIndex;
  const ms = createIndex();
  ms.addAll(docs);
  searchIndex = ms;
  searchIndexKey = key;
  return ms;
}

export function buildSearchIndex(docs: SearchDoc[]): MiniSearch<SearchDoc> {
  return getSearchIndex(docs) ?? createIndex();
}

export function runSearch(docs: SearchDoc[], query: string, limit = 30): SearchDoc[] {
  const q = normalizeDigits(query.trim());
  if (!q) return [];
  const ms = getSearchIndex(docs);
  if (!ms) return [];
  const results = ms.search(q).slice(0, limit);
  return results.map((r) => ({
    id: r.id,
    code: r.code,
    sec: r.sec,
    secTh: r.secTh,
    shard: r.shard,
    snippet: r.snippet,
    courses: r.courses,
    caseCount: r.caseCount
  }));
}
