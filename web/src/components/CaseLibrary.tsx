import { useEffect, useState } from 'react';
import { Briefcase, MessageSquareQuote, Scale } from 'lucide-react';
import type { CaseEntry, LegalPhrase } from '../types';
import { loadCasesIndex, loadPhrases } from '../lib/dataLoader';

interface CaseLibraryProps {
  initialCourseFilter?: string;
  onOpenSection: (sectionId: string) => void;
}

export function CaseLibrary({ initialCourseFilter = 'ALL', onOpenSection }: CaseLibraryProps) {
  const [subTab, setSubTab] = useState<'cases' | 'phrases'>('cases');
  const [cases, setCases] = useState<CaseEntry[]>([]);
  const [phrases, setPhrases] = useState<LegalPhrase[]>([]);
  const [docTypeFilter, setDocTypeFilter] = useState<string>('ALL');
  const [courseFilter, setCourseFilter] = useState<string>(initialCourseFilter);
  const [visibleCount, setVisibleCount] = useState(30);

  useEffect(() => {
    setCourseFilter(initialCourseFilter);
  }, [initialCourseFilter]);

  useEffect(() => {
    loadCasesIndex().then(setCases).catch(console.error);
    loadPhrases().then(setPhrases).catch(console.error);
  }, []);

  const docTypes = ['ALL', 'คำฟ้อง', 'อุทธรณ์', 'ฎีกา', 'คำร้อง', 'คำพิพากษา', 'คำให้การ'];

  const filteredCases = cases.filter((c) => {
    if (docTypeFilter !== 'ALL' && c.docType !== docTypeFilter) return false;
    if (courseFilter !== 'ALL' && !c.courses.includes(courseFilter)) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Sub-tab toggle */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-200/70 dark:bg-slate-800 p-1">
        <button
          onClick={() => setSubTab('cases')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
            subTab === 'cases'
              ? 'bg-white dark:bg-slate-900 text-blue-900 dark:text-blue-300 shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          คลังงานคดีจริง ({filteredCases.length})
        </button>
        <button
          onClick={() => setSubTab('phrases')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
            subTab === 'phrases'
              ? 'bg-white dark:bg-slate-900 text-blue-900 dark:text-blue-300 shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <MessageSquareQuote className="w-4 h-4" />
          คลังสำนวนภาษากฎหมาย
        </button>
      </div>

      {subTab === 'cases' ? (
        <>
          {/* Filters */}
          <div className="space-y-2">
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {docTypes.map((dt) => (
                <button
                  key={dt}
                  onClick={() => setDocTypeFilter(dt)}
                  className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                    docTypeFilter === dt
                      ? 'bg-blue-900 text-white border-blue-900'
                      : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {dt === 'ALL' ? 'ทุกประเภท' : dt}
                </button>
              ))}
            </div>
            {courseFilter !== 'ALL' && (
              <div className="flex items-center justify-between rounded-xl bg-blue-50 dark:bg-blue-950/40 px-3 py-2 text-xs">
                <span className="font-semibold text-blue-800 dark:text-blue-200">
                  กรองตามรายวิชา: {courseFilter}
                </span>
                <button
                  onClick={() => setCourseFilter('ALL')}
                  className="text-blue-700 dark:text-blue-300 underline font-semibold"
                >
                  ล้างตัวกรอง
                </button>
              </div>
            )}
          </div>

          {/* Case Cards */}
          <div className="space-y-3">
            {filteredCases.slice(0, visibleCount).map((c) => (
              <div
                key={c.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 shadow-xs space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-lg bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                    {c.docType}
                  </span>
                  <div className="flex gap-1">
                    {c.courses.slice(0, 2).map((cr) => (
                      <span
                        key={cr}
                        className="rounded-md bg-blue-50 dark:bg-blue-900/40 px-1.5 py-0.5 text-[10px] font-bold text-blue-700 dark:text-blue-300"
                      >
                        {cr}
                      </span>
                    ))}
                  </div>
                </div>

                <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                  {c.title}
                </h4>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-900/50 rounded-xl p-3">
                  {c.excerpts[0] || c.summary}
                </p>

                {c.sections.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {c.sections.slice(0, 8).map((secId) => (
                      <button
                        key={secId}
                        onClick={() => onOpenSection(secId)}
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 dark:bg-indigo-900/40 px-2 py-1 text-[11px] font-semibold text-indigo-800 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-700"
                      >
                        <Scale className="w-3 h-3" />
                        {secId.replace('-', ' ม.')}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {filteredCases.length > visibleCount && (
            <button
              onClick={() => setVisibleCount((v) => v + 30)}
              className="w-full py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800"
            >
              โหลดเพิ่มเติม ({filteredCases.length - visibleCount} เรื่อง)
            </button>
          )}
        </>
      ) : (
        <div className="space-y-3">
          {phrases.map((item, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 space-y-2"
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-blue-700 dark:text-blue-300">{item.category}</span>
                <span className="rounded bg-slate-100 dark:bg-slate-700 px-2 py-0.5 font-semibold text-slate-600 dark:text-slate-300">
                  {item.course}
                </span>
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                “{item.phrase}”
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <strong className="text-slate-800 dark:text-slate-100">ความหมาย:</strong> {item.meaning}
              </p>
              <p className="text-xs text-emerald-700 dark:text-emerald-300 leading-relaxed">
                <strong>การใช้ในงานคดี/ข้อสอบ:</strong> {item.usage}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
