import type {
  Catalog,
  CaseEntry,
  DekaEntry,
  LawHierarchy,
  LawSection,
  LegalPhrase,
  NewLawEntry,
  SearchDoc,
  SectionCaseLink,
  SectionDekaCluster,
  SectionFamily,
  SectionGuide,
  WritingKit
} from '../types';

const cache = new Map<string, unknown>();

async function fetchJson<T>(relPath: string): Promise<T> {
  if (cache.has(relPath)) return cache.get(relPath) as T;
  const res = await fetch(`./db/${relPath}`);
  if (!res.ok) throw new Error(`โหลดข้อมูลไม่สำเร็จ (${relPath}): HTTP ${res.status}`);
  const data = (await res.json()) as T;
  cache.set(relPath, data);
  return data;
}

export function loadCatalog(): Promise<Catalog> {
  return fetchJson<Catalog>('catalog.json');
}

export function loadHierarchy(code: string): Promise<LawHierarchy> {
  return fetchJson<LawHierarchy>(`hierarchy/${code}.json`);
}

export function loadLawShard(shardKey: string): Promise<LawSection[]> {
  return fetchJson<LawSection[]>(`laws/${shardKey}.json`);
}

export function loadCasesIndex(): Promise<CaseEntry[]> {
  return fetchJson<CaseEntry[]>('cases/index.json');
}

export function loadCasesBySection(): Promise<Record<string, SectionCaseLink[]>> {
  return fetchJson<Record<string, SectionCaseLink[]>>('cases/by-section.json');
}

export function loadPhrases(): Promise<LegalPhrase[]> {
  return fetchJson<LegalPhrase[]>('phrases.json');
}

export function loadSearchDocs(): Promise<SearchDoc[]> {
  return fetchJson<SearchDoc[]>('search-docs.json');
}

export function loadDekasIndex(): Promise<DekaEntry[]> {
  return fetchJson<DekaEntry[]>('dekas/index.json');
}

export function loadDekasBySection(): Promise<Record<string, SectionDekaCluster>> {
  return fetchJson<Record<string, SectionDekaCluster>>('dekas/by-section.json');
}

export function loadWritingKit(): Promise<WritingKit> {
  return fetchJson<WritingKit>('writing-kit.json');
}

export function loadSectionFamilies(): Promise<SectionFamily[]> {
  return fetchJson<SectionFamily[]>('families.json');
}

export function loadNewLaws(): Promise<NewLawEntry[]> {
  return fetchJson<NewLawEntry[]>('new-laws.json');
}

export function loadSectionGuides(): Promise<Record<string, SectionGuide>> {
  return fetchJson<Record<string, SectionGuide>>('section-guides.json');
}

export function inferShardForSectionId(sectionId: string): string {
  const [code, secStr] = sectionId.split('-');
  if (code !== 'ccc') return code;
  const n = parseInt(secStr, 10);
  if (n <= 193) return 'ccc-b1';
  if (n <= 452) return 'ccc-b2';
  if (n <= 1011) return 'ccc-b3a';
  if (n <= 1297) return 'ccc-b3b';
  if (n <= 1434) return 'ccc-b4';
  if (n <= 1598) return 'ccc-b5';
  return 'ccc-b6';
}

export async function loadSectionById(sectionId: string): Promise<LawSection | null> {
  const shardKey = inferShardForSectionId(sectionId);
  try {
    const list = await loadLawShard(shardKey);
    return list.find((s) => s.id === sectionId) || null;
  } catch {
    return null;
  }
}
