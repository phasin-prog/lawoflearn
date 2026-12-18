import { describe, expect, it } from 'vitest';
import type { Catalog, SearchDoc } from '../../types';
import { buildSearchIndex, normalizeDigits, runSearch } from '../search';
import { listDatabaseFiles } from '../offlineCache';
import { readSectionParam } from '../../app/useHashRoute';
import { parseRoute } from '../../app/navigation';

const docs: SearchDoc[] = [
  {
    id: 'ccc-420',
    code: 'ccc',
    sec: '420',
    secTh: '๔๒๐',
    shard: 'ccc-b3a',
    snippet: 'ผู้ใดจงใจหรือประมาทเลินเล่อ ทำต่อบุคคลอื่นโดยผิดกฎหมายให้เขาเสียหาย',
    courses: ['LAW2102'],
    caseCount: 3
  },
  {
    id: 'ccc-1382',
    code: 'ccc',
    sec: '1382',
    secTh: '๑๓๘๒',
    shard: 'ccc-b4',
    snippet: 'ผู้ใดครอบครองปรปักษ์ซึ่งทรัพย์สินของผู้อื่นเป็นเวลา ten ปี',
    courses: ['LAW2101'],
    caseCount: 1
  }
];

describe('search', () => {
  it('does not poison the cache when called with empty docs (regression)', () => {
    // จำลอง QuickJumpModal ที่ค้นก่อน search-docs.json โหลดเสร็จ
    expect(runSearch([], '420', 5)).toEqual([]);
    const results = runSearch(docs, '420', 5);
    expect(results.length).toBe(1);
    expect(results[0].id).toBe('ccc-420');
  });

  it('finds Thai text and normalizes Thai digits', () => {
    expect(normalizeDigits('๔๒๐')).toBe('420');
    const results = runSearch(docs, 'ประมาทเลินเล่อ', 5);
    expect(results[0].id).toBe('ccc-420');
    expect(runSearch(docs, '๑๓๘๒', 5)[0].id).toBe('ccc-1382');
  });

  it('buildSearchIndex returns usable index', () => {
    const idx = buildSearchIndex(docs);
    expect(idx.search('1382').length).toBeGreaterThan(0);
  });
});

describe('offline cache file list', () => {
  it('covers catalog, hierarchy, shards and feature data files', () => {
    const catalog = {
      codes: [
        { code: 'ccc', shortName: 'ป.พ.พ.' },
        { code: 'pc', shortName: 'ป.อ.' }
      ],
      shardManifest: { ccc: ['ccc-b1', 'ccc-b2'], pc: ['pc'] }
    } as unknown as Catalog;
    const files = listDatabaseFiles(catalog);
    expect(files).toContain('catalog.json');
    expect(files).toContain('hierarchy/ccc.json');
    expect(files).toContain('hierarchy/pc.json');
    expect(files).toContain('laws/ccc-b1.json');
    expect(files).toContain('laws/pc.json');
    expect(files).toContain('cases/index.json');
    expect(files).toContain('cases/by-section.json');
    expect(files).toContain('dekas/index.json');
    expect(files).toContain('section-guides.json');
    expect(new Set(files).size).toBe(files.length);
  });
});

describe('hash deep link', () => {
  it('parses route and section param from hash', () => {
    expect(parseRoute('#/knowledge?section=ccc-420')).toBe('knowledge');
    expect(readSectionParam('#/knowledge?section=ccc-420')).toBe('ccc-420');
    expect(readSectionParam('#/knowledge?section=ccc-1096%20%E0%B8%97%E0%B8%A7%E0%B8%B4')).toBe(
      'ccc-1096 ทวิ'
    );
    expect(readSectionParam('#/knowledge')).toBeNull();
    expect(readSectionParam('#/knowledge?section=bad')).toBeNull();
  });
});
