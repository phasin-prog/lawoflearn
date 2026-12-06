import { useEffect, useRef, useState } from 'react';
import { Download, Moon, Search, Sun, Upload } from 'lucide-react';
import type { SearchDoc } from '../types';
import { loadSearchDocs } from '../lib/dataLoader';
import { runSearch } from '../lib/search';
import { exportBackupJSON, importBackupJSON } from '../lib/db';

interface SearchAndSettingsProps {
  darkMode: boolean;
  onToggleDark: () => void;
  fontSize: number;
  onChangeFontSize: (size: number) => void;
  onOpenSection: (sectionId: string) => void;
}

export function SearchAndSettings({
  darkMode,
  onToggleDark,
  fontSize,
  onChangeFontSize,
  onOpenSection
}: SearchAndSettingsProps) {
  const [query, setQuery] = useState('');
  const [docs, setDocs] = useState<SearchDoc[]>([]);
  const [results, setResults] = useState<SearchDoc[]>([]);
  const [backupMsg, setBackupMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadSearchDocs().then(setDocs).catch(console.error);
  }, []);

  useEffect(() => {
    if (!query.trim() || docs.length === 0) {
      setResults([]);
      return;
    }
    setResults(runSearch(docs, query, 30));
  }, [query, docs]);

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
          ค้นหามาตรา / คำสำคัญ (ออฟไลน์)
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
            placeholder="พิมพ์เลขมาตรา เช่น 420, ๑๓๘๒ หรือคำว่า ครอบครองปรปักษ์..."
            className="w-full rounded-lg border border-hairline bg-paper pl-9 pr-3 py-2.5 text-xs text-ink"
          />
        </div>

        {query.trim() && results.length === 0 && (
          <div className="rounded-lg border border-hairline bg-paper p-4 text-center text-xs text-ink-muted">
            ไม่พบมาตราที่ตรงกับ “{query.trim()}” ลองค้นด้วยเลขมาตรา เช่น 420 หรือคำสั้น ๆ
          </div>
        )}

        {results.length > 0 && (
          <div className="rounded-lg border border-hairline divide-y divide-hairline max-h-80 overflow-y-auto">
            {results.map((r) => (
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
