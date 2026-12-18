import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, HardDriveDownload, Moon, Search, Sun, Upload } from 'lucide-react';
import type { CaseEntry, Catalog, DekaEntry, SearchDoc, SectionFamily } from '../types';
import {
  loadCasesIndex,
  loadDekasIndex,
  loadSearchDocs,
  loadSectionFamilies
} from '../lib/dataLoader';
import { normalizeDigits, runSearch } from '../lib/search';
import { db, exportBackupJSON, importBackupJSON, type Bookmark } from '../lib/db';
import { collectBookmarkTags } from '../lib/customCourses';
import { formatSectionRef } from '../lib/lawLabels';
import { countCachedDatabaseFiles, listDatabaseFiles, warmOfflineCache } from '../lib/offlineCache';
import { handleTabListKeyDown } from '../lib/a11y';

interface SearchAndSettingsProps {
  catalog: Catalog;
  darkMode: boolean;
  onToggleDark: () => void;
  fontSize: number;
  onChangeFontSize: (size: number) => void;
  onOpenSection: (sectionId: string) => void;
}

type SearchScope = 'ALL' | 'laws' | 'dekas' | 'families' | 'cases';

export function SearchAndSettings({
  catalog,
  darkMode,
  onToggleDark,
  fontSize,
  onChangeFontSize,
  onOpenSection
}: SearchAndSettingsProps) {
  const totalDbFiles = useMemo(() => listDatabaseFiles(catalog).length, [catalog]);
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<SearchScope>('ALL');
  const [docs, setDocs] = useState<SearchDoc[]>([]);
  const [dekas, setDekas] = useState<DekaEntry[]>([]);
  const [families, setFamilies] = useState<SectionFamily[]>([]);
  const [cases, setCases] = useState<CaseEntry[]>([]);
  const [lawResults, setLawResults] = useState<SearchDoc[]>([]);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [tagFilter, setTagFilter] = useState<string>('ALL');
  const [backupMsg, setBackupMsg] = useState('');
  const [offline, setOffline] = useState<{
    running: boolean;
    done: number;
    total: number;
    failed: number;
    cached: number | null;
  }>({ running: false, done: 0, total: totalDbFiles, failed: 0, cached: null });
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadSearchDocs().then(setDocs).catch(console.error);
    loadDekasIndex().then(setDekas).catch(console.error);
    loadSectionFamilies().then(setFamilies).catch(console.error);
    loadCasesIndex().then(setCases).catch(console.error);
    db.bookmarks.orderBy('createdAt').reverse().toArray().then(setBookmarks).catch(console.error);
    countCachedDatabaseFiles(catalog)
      .then((cached) => setOffline((s) => ({ ...s, cached })))
      .catch(console.error);
  }, [catalog]);

  async function handleDownloadOffline() {
    setOffline({
      running: true,
      done: 0,
      total: totalDbFiles,
      failed: 0,
      cached: offline.cached
    });
    const result = await warmOfflineCache(catalog, (p) =>
      setOffline({
        running: true,
        done: p.done,
        total: p.total,
        failed: p.failed.length,
        cached: p.done - p.failed.length
      })
    );
    setOffline({
      running: false,
      done: result.done,
      total: result.total,
      failed: result.failed.length,
      cached: result.done - result.failed.length
    });
  }

  const bookmarkTagCounts = useMemo(() => collectBookmarkTags(bookmarks), [bookmarks]);

  const filteredBookmarks = useMemo(() => {
    if (tagFilter === 'ALL') return bookmarks;
    const wanted = tagFilter.toLowerCase();
    return bookmarks.filter((b) => (b.tags ?? []).some((t) => t.toLowerCase() === wanted));
  }, [bookmarks, tagFilter]);

  useEffect(() => {
    if (!query.trim() || docs.length === 0) {
      setLawResults([]);
      return;
    }
    setLawResults(runSearch(docs, query, 20));
  }, [query, docs]);

  const normQ = normalizeDigits(query.trim()).toLowerCase();

  const dekaResults = useMemo(() => {
    if (!normQ) return [];
    return dekas
      .filter((d) =>
        normalizeDigits(`${d.dekaNo} ${d.title} ${d.issue} ${d.holding} ${d.sections.join(' ')}`)
          .toLowerCase()
          .includes(normQ)
      )
      .slice(0, 10);
  }, [normQ, dekas]);

  const familyResults = useMemo(() => {
    if (!normQ) return [];
    return families
      .filter((f) =>
        normalizeDigits(`${f.title} ${f.summary} ${f.courses.join(' ')} ${f.root.label}`)
          .toLowerCase()
          .includes(normQ)
      )
      .slice(0, 8);
  }, [normQ, families]);

  const caseResults = useMemo(() => {
    if (!normQ) return [];
    return cases
      .filter((c) =>
        normalizeDigits(`${c.title} ${c.docType} ${c.summary} ${c.sections.join(' ')}`)
          .toLowerCase()
          .includes(normQ)
      )
      .slice(0, 10);
  }, [normQ, cases]);

  const totalHits =
    (scope === 'ALL' || scope === 'laws' ? lawResults.length : 0) +
    (scope === 'ALL' || scope === 'dekas' ? dekaResults.length : 0) +
    (scope === 'ALL' || scope === 'families' ? familyResults.length : 0) +
    (scope === 'ALL' || scope === 'cases' ? caseResults.length : 0);

  async function handleExport() {
    const json = await exportBackupJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ru-law-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMsg('ดาวน์โหลดไฟล์สำรองข้อมูลแล้ว');
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const confirmed = window.confirm(
      'การนำเข้าจะแทนที่ข้อมูลในเครื่องทั้งหมด (บุ๊กมาร์ก โน้ต ความคืบหน้า แผนเรียน แฟ้มคดี ฯลฯ) ด้วยไฟล์สำรองนี้ ต้องการดำเนินการต่อหรือไม่?'
    );
    if (!confirmed) {
      e.target.value = '';
      return;
    }
    try {
      const text = await file.text();
      await importBackupJSON(text);
      const refreshedBookmarks = await db.bookmarks
        .orderBy('createdAt')
        .reverse()
        .toArray();
      setBookmarks(refreshedBookmarks);
      window.dispatchEvent(new Event('ru-law-backup-imported'));
      setBackupMsg('กู้คืนข้อมูลสำเร็จ');
    } catch (err) {
      setBackupMsg(err instanceof Error ? err.message : 'นำเข้าไม่สำเร็จ');
    } finally {
      e.target.value = '';
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-hairline bg-surface p-4 space-y-3">
        <label htmlFor="offline-law-search" className="block text-xs font-bold text-ink">
          ค้นหาแบบรวมศูนย์ (ตัวบท + ฎีกา + ตระกูลมาตรา + งานคดี)
        </label>
        <div className="relative">
          <Search
            className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2"
            strokeWidth={1.5}
          />
          <input
            id="offline-law-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="พิมพ์เลขมาตรา 420, เลขฎีกา 5055, LAW1103 หรือคำว่า ครอบครองปรปักษ์..."
            className="w-full rounded-lg border border-hairline bg-paper pl-9 pr-3 py-2.5 text-xs text-ink"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {[
            { key: 'ALL', label: 'ทั้งหมด' },
            { key: 'laws', label: `ตัวบท (${lawResults.length})` },
            { key: 'dekas', label: `ฎีกา (${dekaResults.length})` },
            { key: 'families', label: `ตระกูล (${familyResults.length})` },
            { key: 'cases', label: `งานคดี (${caseResults.length})` }
          ].map((s) => (
            <button
              key={s.key}
              type="button"
              aria-pressed={scope === s.key}
              onClick={() => setScope(s.key as SearchScope)}
              className={`min-h-[32px] shrink-0 px-2.5 py-1 rounded-md text-[11px] font-semibold border ${
                scope === s.key
                  ? 'bg-ink text-paper border-ink'
                  : 'bg-paper text-ink-secondary border-hairline'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {normQ && totalHits === 0 && (
          <div className="rounded-lg border border-hairline bg-paper p-4 text-center text-xs text-ink-muted">
            ไม่พบข้อมูลที่ตรงกับ “{query.trim()}” ลองค้นด้วยเลขมาตรา เช่น 420 หรือคำสั้น ๆ
          </div>
        )}

        {normQ && totalHits > 0 && (
          <div className="space-y-3 max-h-[28rem] overflow-y-auto pt-1">
            {(scope === 'ALL' || scope === 'laws') && lawResults.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-ink-muted">ตัวบทกฎหมาย</div>
                <div className="rounded-lg border border-hairline divide-y divide-hairline">
                  {lawResults.map((r) => (
                    <button
                      key={r.id}
                      onClick={() => onOpenSection(r.id)}
                      className="w-full text-left px-3 py-2.5 hover:bg-paper"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-accent">
                          {r.code.toUpperCase()} · มาตรา {r.sec}
                        </span>
                        {r.caseCount > 0 && (
                          <span className="tabular-nums text-[11px] text-ink-muted">{r.caseCount} คดี</span>
                        )}
                      </div>
                      <p className="font-law font-law-snippet mt-1 text-xs text-ink-secondary line-clamp-2">{r.snippet}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {(scope === 'ALL' || scope === 'dekas') && dekaResults.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-ink-muted">คำพิพากษาศาลฎีกา</div>
                <div className="rounded-lg border border-hairline divide-y divide-hairline">
                  {dekaResults.map((d) => (
                    <button
                      key={d.id}
                      onClick={() => d.sections[0] && onOpenSection(d.sections[0])}
                      className="w-full text-left px-3 py-2.5 hover:bg-paper"
                    >
                      <div className="text-xs font-bold text-accent">
                        ฎีกาที่ {d.dekaNo} · {d.relationType}
                      </div>
                      <div className="text-xs font-semibold text-ink mt-0.5">{d.title}</div>
                      <p className="text-[11px] text-ink-secondary line-clamp-2 mt-0.5">{d.holding}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {(scope === 'ALL' || scope === 'families') && familyResults.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-ink-muted">ตระกูลมาตรา</div>
                <div className="rounded-lg border border-hairline divide-y divide-hairline">
                  {familyResults.map((f) => (
                    <button
                      key={f.id}
                      onClick={() => onOpenSection(f.root.sectionId)}
                      className="w-full text-left px-3 py-2.5 hover:bg-paper"
                    >
                      <div className="text-xs font-bold text-accent">{f.courses.join(' · ')}</div>
                      <div className="text-xs font-semibold text-ink mt-0.5">{f.title}</div>
                      <p className="text-[11px] text-ink-secondary line-clamp-1 mt-0.5">{f.summary}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {(scope === 'ALL' || scope === 'cases') && caseResults.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-ink-muted">คลังงานคดีจริง</div>
                <div className="rounded-lg border border-hairline divide-y divide-hairline">
                  {caseResults.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => c.sections[0] && onOpenSection(c.sections[0])}
                      className="w-full text-left px-3 py-2.5 hover:bg-paper"
                    >
                      <div className="text-xs font-bold text-accent">{c.docType}</div>
                      <div className="text-xs font-semibold text-ink mt-0.5">{c.title}</div>
                      <p className="text-[11px] text-ink-secondary line-clamp-2 mt-0.5">{c.summary}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-hairline bg-surface p-4 space-y-3">
        <h3 className="text-xs font-bold text-ink-muted">
          บุ๊กมาร์กของฉัน ({bookmarks.length})
        </h3>

        {bookmarks.length === 0 ? (
          <p className="text-xs leading-relaxed text-ink-muted">
            ยังไม่มีบุ๊กมาร์ก · เปิดมาตราใดแล้วกดไอคอนบุ๊กมาร์ก จากนั้นติดแท็ก (เช่น “ออกสอบบ่อย”)
            ในส่วนโน้ตของมาตรานั้น รายการจะมาแสดงและกรองตามแท็กได้ที่นี่
          </p>
        ) : (
          <>
            <div
              className="flex flex-wrap gap-1.5"
              role="tablist"
              aria-label="กรองบุ๊กมาร์กตามแท็ก"
              onKeyDown={(e) =>
                handleTabListKeyDown(
                  e,
                  ['ALL', ...bookmarkTagCounts.map((t) => t.tag)],
                  tagFilter,
                  setTagFilter
                )
              }
            >
              <button
                type="button"
                role="tab"
                aria-selected={tagFilter === 'ALL'}
                tabIndex={tagFilter === 'ALL' ? 0 : -1}
                onClick={() => setTagFilter('ALL')}
                className={`min-h-[32px] rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
                  tagFilter === 'ALL'
                    ? 'border-ink bg-ink text-paper'
                    : 'border-hairline bg-paper text-ink-secondary'
                }`}
              >
                ทุกแท็ก ({bookmarks.length})
              </button>
              {bookmarkTagCounts.map(({ tag, count }) => (
                <button
                  key={tag}
                  type="button"
                  role="tab"
                  aria-selected={tagFilter === tag}
                  tabIndex={tagFilter === tag ? 0 : -1}
                  onClick={() => setTagFilter(tag)}
                  className={`min-h-[32px] rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
                    tagFilter === tag
                      ? 'border-ink bg-ink text-paper'
                      : 'border-hairline bg-paper text-ink-secondary'
                  }`}
                >
                  {tag} ({count})
                </button>
              ))}
            </div>

            {filteredBookmarks.length === 0 ? (
              <p className="text-xs text-ink-muted">ไม่มีบุ๊กมาร์กในแท็ก “{tagFilter}”</p>
            ) : (
              <div className="divide-y divide-hairline rounded-lg border border-hairline bg-paper">
                {filteredBookmarks.map((b) => (
                  <button
                    key={b.sectionId}
                    type="button"
                    onClick={() => onOpenSection(b.sectionId)}
                    className="w-full px-3.5 py-2.5 text-left hover:bg-subtle/60"
                  >
                    <span className="text-xs font-bold text-accent">
                      {formatSectionRef(b.sectionId)}
                    </span>
                    {(b.tags?.length ?? 0) > 0 && (
                      <span className="ml-2 text-[11px] text-ink-muted">
                        {(b.tags ?? []).join(' · ')}
                      </span>
                    )}
                    <span className="tabular-nums block text-[11px] text-ink-muted">
                      บันทึกเมื่อ {new Date(b.createdAt).toLocaleDateString('th-TH')}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <div className="rounded-xl border border-hairline bg-surface p-4 space-y-4">
        <h3 className="text-xs font-bold text-ink-muted">ตั้งค่าการอ่าน</h3>

        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-ink">โหมดสีหน้าจอ</span>
          <button
            onClick={onToggleDark}
            aria-pressed={darkMode}
            className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-paper px-3 py-1.5 text-xs font-semibold text-ink"
          >
            {darkMode ? <Sun className="w-3.5 h-3.5" strokeWidth={1.5} /> : <Moon className="w-3.5 h-3.5" strokeWidth={1.5} />}
            {darkMode ? 'โหมดกระดาษ' : 'โหมดมืด'}
          </button>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <label htmlFor="law-font-size" className="font-medium text-ink">
              ขนาดตัวอักษรตัวบท
            </label>
            <span className="tabular-nums font-bold text-accent">{fontSize}px</span>
          </div>
          <input
            id="law-font-size"
            type="range"
            min={14}
            max={22}
            value={fontSize}
            onChange={(e) => onChangeFontSize(Number(e.target.value))}
            className="min-h-[32px] w-full accent-accent"
          />
        </div>
      </div>

      <div className="rounded-xl border border-hairline bg-surface p-4 space-y-3">
        <h3 className="text-xs font-bold text-ink-muted">ข้อมูลออฟไลน์ในเครื่อง</h3>
        <p className="text-xs text-ink-secondary leading-relaxed">
          ตัวบท ผังฎีกา และคลังคดีทั้งหมดจะถูกเก็บในเครื่องเพื่อเปิดใช้ได้แบบออฟไลน์ 100%
          (ดาวน์โหลดครั้งแรกประมาณ 17 MB · ครั้งถัดไปใช้จากแคชในเครื่องทันที)
        </p>
        <div className="flex items-center justify-between gap-2">
          <span className="tabular-nums text-[11px] text-ink-muted">
            {offline.running
              ? `กำลังบันทึก ${offline.done}/${offline.total} ไฟล์`
              : offline.failed > 0
                ? `บันทึกไม่สำเร็จ ${offline.failed} ไฟล์ · ลองใหม่อีกครั้ง`
                : offline.cached !== null
                  ? `พร้อมออฟไลน์แล้ว ${offline.cached}/${totalDbFiles} ไฟล์`
                  : `ยังไม่ได้ตรวจสอบแคช (${totalDbFiles} ไฟล์)`}
          </span>
          <button
            type="button"
            onClick={() => void handleDownloadOffline()}
            disabled={offline.running}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold text-on-accent disabled:opacity-60"
          >
            <HardDriveDownload className="w-3.5 h-3.5" strokeWidth={1.5} />
            {offline.running ? 'กำลังดาวน์โหลด…' : 'ดาวน์โหลดข้อมูลออฟไลน์ทั้งหมด'}
          </button>
        </div>
        {offline.running && (
          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-subtle"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={offline.total}
            aria-valuenow={offline.done}
            aria-label="ความคืบหน้าการดาวน์โหลดข้อมูลออฟไลน์"
          >
            <div
              className="h-full bg-accent transition-all"
              style={{ width: `${Math.round((offline.done / Math.max(1, offline.total)) * 100)}%` }}
            />
          </div>
        )}
      </div>

      <div className="rounded-xl border border-hairline bg-surface p-4 space-y-3">
        <h3 className="text-xs font-bold text-ink-muted">สำรองข้อมูลส่วนตัว</h3>
        <p className="text-xs text-ink-secondary leading-relaxed">
          บุ๊กมาร์ก โน้ตย่อ และความคืบหน้าทั้งหมดถูกเก็บในเครื่องคุณ สามารถส่งออกเป็นไฟล์ JSON เพื่อย้ายเครื่องได้
        </p>
        <div className="flex gap-2">
          <button
            onClick={handleExport}
            className="min-h-[40px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-ink py-2.5 text-xs font-semibold text-paper"
          >
            <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
            ส่งออก JSON
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[40px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-hairline bg-paper py-2.5 text-xs font-semibold text-ink"
          >
            <Upload className="w-3.5 h-3.5" strokeWidth={1.5} />
            นำเข้า JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            aria-label="เลือกไฟล์ JSON สำรองข้อมูล"
            onChange={handleImport}
            className="hidden"
          />
        </div>
        {backupMsg && <p className="text-xs font-semibold text-success">{backupMsg}</p>}
      </div>
    </div>
  );
}
