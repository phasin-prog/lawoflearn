import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Moon, Search, Sun, Upload } from 'lucide-react';
import type { CaseEntry, DekaEntry, SearchDoc, SectionFamily } from '../types';
import {
  loadCasesIndex,
  loadDekasIndex,
  loadSearchDocs,
  loadSectionFamilies
} from '../lib/dataLoader';
import { normalizeDigits, runSearch } from '../lib/search';
import { exportBackupJSON, importBackupJSON } from '../lib/db';

interface SearchAndSettingsProps {
  darkMode: boolean;
  onToggleDark: () => void;
  fontSize: number;
  onChangeFontSize: (size: number) => void;
  onOpenSection: (sectionId: string) => void;
}

type SearchScope = 'ALL' | 'laws' | 'dekas' | 'families' | 'cases';

export function SearchAndSettings({
  darkMode,
  onToggleDark,
  fontSize,
  onChangeFontSize,
  onOpenSection
}: SearchAndSettingsProps) {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<SearchScope>('ALL');
  const [docs, setDocs] = useState<SearchDoc[]>([]);
  const [dekas, setDekas] = useState<DekaEntry[]>([]);
  const [families, setFamilies] = useState<SectionFamily[]>([]);
  const [cases, setCases] = useState<CaseEntry[]>([]);
  const [lawResults, setLawResults] = useState<SearchDoc[]>([]);
  const [backupMsg, setBackupMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadSearchDocs().then(setDocs).catch(console.error);
    loadDekasIndex().then(setDekas).catch(console.error);
    loadSectionFamilies().then(setFamilies).catch(console.error);
    loadCasesIndex().then(setCases).catch(console.error);
  }, []);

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
    try {
      const text = await file.text();
      await importBackupJSON(text);
      setBackupMsg('กู้คืนข้อมูลสำเร็จ');
    } catch (err) {
      setBackupMsg(err instanceof Error ? err.message : 'นำเข้าไม่สำเร็จ');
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
              onClick={() => setScope(s.key as SearchScope)}
              className={`min-h-[30px] shrink-0 px-2.5 py-1 rounded-md text-[11px] font-semibold border ${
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
                      <p className="font-law mt-1 text-xs text-ink-secondary line-clamp-2">{r.snippet}</p>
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
            className="w-full accent-accent"
          />
        </div>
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
