import { useEffect, useRef, useState } from 'react';
import { Download, Moon, Search, Sun, Upload, Briefcase } from 'lucide-react';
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
      setBackupMsg('กู้คืนข้อมูลสำเร็จ!');
    } catch (err) {
      setBackupMsg(err instanceof Error ? err.message : 'นำเข้าไม่สำเร็จ');
    }
  }

  return (
    <div className="space-y-5">
      {/* Offline Search Box */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 space-y-3 shadow-xs">
        <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
          ค้นหามาตรา / คำสำคัญ (ออฟไลน์ 100%)
        </label>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="พิมพ์เลขมาตรา เช่น 420, ๑๓๘๒ หรือคำว่า ครอบครองปรปักษ์..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-9 pr-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {results.length > 0 && (
          <div className="space-y-2 pt-1 max-h-80 overflow-y-auto">
            {results.map((r) => (
              <button
                key={r.id}
                onClick={() => onOpenSection(r.id)}
                className="w-full text-left rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 p-3 hover:border-blue-400"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-800 dark:text-blue-300">
                    {r.code.toUpperCase()} • มาตรา {r.sec}
                  </span>
                  {r.caseCount > 0 && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                      <Briefcase className="w-3 h-3" />
                      {r.caseCount} คดี
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                  {r.snippet}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Display Settings */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">ตั้งค่าการอ่าน</h3>

        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-700 dark:text-slate-300">โหมดสีหน้าจอ</span>
          <button
            onClick={onToggleDark}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
            {darkMode ? 'โหมดสว่าง' : 'โหมดมืด'}
          </button>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-medium text-slate-700 dark:text-slate-300">ขนาดตัวอักษรตัวบท</span>
            <span className="font-bold text-blue-700 dark:text-blue-300">{fontSize}px</span>
          </div>
          <input
            type="range"
            min={14}
            max={22}
            value={fontSize}
            onChange={(e) => onChangeFontSize(Number(e.target.value))}
            className="w-full accent-blue-700"
          />
        </div>
      </div>

      {/* IndexedDB Backup */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">สำรองข้อมูลส่วนตัว (Zero-API)</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          บุ๊กมาร์ก โน้ตย่อ และความคืบหน้าการท่องตัวบททั้งหมดถูกเก็บในเครื่องคุณ (IndexedDB) สามารถส่งออกเป็นไฟล์ JSON เพื่อย้ายเครื่องได้
        </p>
        <div className="flex gap-2">
          <button
            onClick={handleExport}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-900 py-2.5 text-xs font-bold text-white"
          >
            <Download className="w-4 h-4" />
            ส่งออก JSON
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-600 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200"
          >
            <Upload className="w-4 h-4" />
            นำเข้า JSON
          </button>
          <input ref={fileInputRef} type="file" accept=".json" onChange={handleImport} className="hidden" />
        </div>
        {backupMsg && <p className="text-xs font-semibold text-emerald-600">{backupMsg}</p>}
      </div>
    </div>
  );
}
