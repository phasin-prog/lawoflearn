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

export function buildSearchIndex(docs: SearchDoc[]): MiniSearch<SearchDoc> {
  if (searchIndex) return searchIndex;
  const ms = new MiniSearch<SearchDoc>({
    fields: ['sec', 'secTh', 'snippet', 'code'],
    storeFields: ['id', 'code', 'sec', 'secTh', 'shard', 'snippet', 'courses', 'caseCount'],
    tokenize: tokenizeThai,
    searchOptions: {
      prefix: true,
      fuzzy: 0.15,
      boost: { sec: 4, secTh: 4, snippet: 1 }
    }
  });
  ms.addAll(docs);
  searchIndex = ms;
  return ms;
}

export function runSearch(docs: SearchDoc[], query: string, limit = 30): SearchDoc[] {
  const q = normalizeDigits(query.trim());
  if (!q) return [];
  const ms = buildSearchIndex(docs);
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
