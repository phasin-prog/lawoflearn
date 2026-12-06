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
      {/* Offline Search */}
      <div className="rounded-xl border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] p-4 space-y-3">
        <label className="text-xs font-bold text-[#18181B] dark:text-[#F4F4F5]">
          ค้นหามาตรา / คำสำคัญ (ออฟไลน์)
        </label>
        <div className="relative">
          <Search className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="พิมพ์เลขมาตรา เช่น 420, ๑๓๘๒ หรือคำว่า ครอบครองปรปักษ์..."
            className="w-full rounded-lg border border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5] dark:bg-[#111113] pl-9 pr-3 py-2.5 text-xs text-[#18181B] dark:text-[#F4F4F5] focus:outline-none focus:border-[#8B1E24]"
          />
        </div>

        {results.length > 0 && (
          <div className="rounded-lg border border-[#E6E3DC] dark:border-[#2A2A2F] divide-y divide-[#E6E3DC] dark:divide-[#2A2A2F] max-h-80 overflow-y-auto">
            {results.map((r) => (
              <button
                key={r.id}
                onClick={() => onOpenSection(r.id)}
                className="w-full text-left px-3 py-2.5 hover:bg-[#FAF9F5] dark:hover:bg-[#222226]"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#8B1E24] dark:text-[#E06C75]">
                    {r.code.toUpperCase()} · มาตรา {r.sec}
                  </span>
                  {r.caseCount > 0 && (
                    <span className="text-[10px] text-[#71717A]">{r.caseCount} คดี</span>
                  )}
                </div>
                <p className="font-law mt-1 text-xs text-[#52525B] dark:text-[#A1A1AA] line-clamp-2">
                  {r.snippet}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Display Settings */}
      <div className="rounded-xl border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] p-4 space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA]">
          ตั้งค่าการอ่าน
        </h3>

        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[#18181B] dark:text-[#F4F4F5]">โหมดสีหน้าจอ</span>
          <button
            onClick={onToggleDark}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5] dark:bg-[#222226] px-3 py-1.5 text-xs font-semibold"
          >
            {darkMode ? <Sun className="w-3.5 h-3.5" strokeWidth={1.5} /> : <Moon className="w-3.5 h-3.5" strokeWidth={1.5} />}
            {darkMode ? 'โหมดกระดาษ' : 'โหมดมืด'}
          </button>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-medium text-[#18181B] dark:text-[#F4F4F5]">ขนาดตัวอักษรตัวบท</span>
            <span className="font-bold text-[#8B1E24] dark:text-[#E06C75]">{fontSize}px</span>
          </div>
          <input
            type="range"
            min={14}
            max={22}
            value={fontSize}
            onChange={(e) => onChangeFontSize(Number(e.target.value))}
            className="w-full accent-[#8B1E24]"
          />
        </div>
      </div>

      {/* IndexedDB Backup */}
      <div className="rounded-xl border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] p-4 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA]">
          สำรองข้อมูลส่วนตัว
        </h3>
        <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
          บุ๊กมาร์ก โน้ตย่อ และความคืบหน้าทั้งหมดถูกเก็บในเครื่องคุณ สามารถส่งออกเป็นไฟล์ JSON เพื่อย้ายเครื่องได้
        </p>
        <div className="flex gap-2">
          <button
            onClick={handleExport}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#18181B] dark:bg-[#F4F4F5] py-2.5 text-xs font-semibold text-white dark:text-[#111113]"
          >
            <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
            ส่งออก JSON
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5] dark:bg-[#222226] py-2.5 text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5]"
          >
            <Upload className="w-3.5 h-3.5" strokeWidth={1.5} />
            นำเข้า JSON
          </button>
          <input ref={fileInputRef} type="file" accept=".json" onChange={handleImport} className="hidden" />
        </div>
        {backupMsg && (
          <p className="text-xs font-semibold text-[#166534] dark:text-emerald-400">{backupMsg}</p>
        )}
      </div>
    </div>
  );
}
