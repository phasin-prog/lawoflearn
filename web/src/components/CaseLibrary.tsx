import { useEffect, useState } from 'react';
import type { CaseEntry } from '../types';
import { loadCasesIndex } from '../lib/dataLoader';
import { WritingTutor } from './WritingTutor';

interface CaseLibraryProps {
  initialCourseFilter?: string;
  onOpenSection: (sectionId: string) => void;
}

export function CaseLibrary({ initialCourseFilter = 'ALL', onOpenSection }: CaseLibraryProps) {
  const [subTab, setSubTab] = useState<'cases' | 'phrases'>('cases');
  const [cases, setCases] = useState<CaseEntry[]>([]);
  const [docTypeFilter, setDocTypeFilter] = useState<string>('ALL');
  const [courseFilter, setCourseFilter] = useState<string>(initialCourseFilter);
  const [visibleCount, setVisibleCount] = useState(30);

  useEffect(() => {
    setCourseFilter(initialCourseFilter);
  }, [initialCourseFilter]);

  useEffect(() => {
    loadCasesIndex().then(setCases).catch(console.error);
  }, []);

  const docTypes = ['ALL', 'คำฟ้อง', 'อุทธรณ์', 'ฎีกา', 'คำร้อง', 'คำพิพากษา', 'คำให้การ'];

  const filteredCases = cases.filter((c) => {
    if (docTypeFilter !== 'ALL' && c.docType !== docTypeFilter) return false;
    if (courseFilter !== 'ALL' && !c.courses.includes(courseFilter)) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Minimal Tab Switcher */}
      <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[#F3F1EC] dark:bg-[#222226] p-1">
        <button
          onClick={() => setSubTab('cases')}
          className={`rounded-md py-2 text-xs font-semibold transition ${
            subTab === 'cases'
              ? 'bg-white dark:bg-[#18181B] text-[#18181B] dark:text-[#F4F4F5]'
              : 'text-[#71717A] dark:text-[#A1A1AA]'
          }`}
        >
          คลังงานคดี ({filteredCases.length})
        </button>
        <button
          onClick={() => setSubTab('phrases')}
          className={`rounded-md py-2 text-xs font-semibold transition ${
            subTab === 'phrases'
              ? 'bg-white dark:bg-[#18181B] text-[#18181B] dark:text-[#F4F4F5]'
              : 'text-[#71717A] dark:text-[#A1A1AA]'
          }`}
        >
          คลังศัพท์ & ภาษากฎหมาย
        </button>
      </div>

      {subTab === 'cases' ? (
        <>
          <div className="space-y-2">
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {docTypes.map((dt) => (
                <button
                  key={dt}
                  onClick={() => setDocTypeFilter(dt)}
                  className={`shrink-0 px-3 py-1 rounded-md text-xs font-medium border ${
                    docTypeFilter === dt
                      ? 'bg-[#18181B] text-white border-[#18181B] dark:bg-[#F4F4F5] dark:text-[#111113]'
                      : 'bg-white dark:bg-[#18181B] text-[#52525B] dark:text-[#A1A1AA] border-[#E6E3DC] dark:border-[#2A2A2F]'
                  }`}
                >
                  {dt === 'ALL' ? 'ทุกประเภท' : dt}
                </button>
              ))}
            </div>
            {courseFilter !== 'ALL' && (
              <div className="flex items-center justify-between rounded-lg border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] px-3 py-2 text-xs">
                <span className="font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                  วิชา: {courseFilter}
                </span>
                <button
                  onClick={() => setCourseFilter('ALL')}
                  className="text-[#8B1E24] dark:text-[#E06C75] font-semibold hover:underline"
                >
                  ล้างตัวกรอง
                </button>
              </div>
            )}
          </div>

          <div className="space-y-3">
            {filteredCases.slice(0, visibleCount).map((c) => (
              <article
                key={c.id}
                className="rounded-xl border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-[#8B1E24] dark:text-[#E06C75]">{c.docType}</span>
                  <span className="text-[#71717A] dark:text-[#A1A1AA]">{c.courses.slice(0, 2).join(' · ')}</span>
                </div>

                <h4 className="text-sm font-bold text-[#18181B] dark:text-[#F4F4F5] leading-snug">
                  {c.title}
                </h4>

                <p className="border-l-2 border-[#E6E3DC] dark:border-[#2A2A2F] pl-3 text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                  {c.excerpts[0] || c.summary}
                </p>

                {c.sections.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {c.sections.slice(0, 8).map((secId) => (
                      <button
                        key={secId}
                        onClick={() => onOpenSection(secId)}
                        className="rounded-md border border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5] dark:bg-[#222226] px-2 py-0.5 text-[11px] font-medium text-[#18181B] dark:text-[#F4F4F5] hover:border-[#8B1E24]"
                      >
                        {secId.replace('-', ' ม.')}
                      </button>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>

          {filteredCases.length > visibleCount && (
            <button
              onClick={() => setVisibleCount((v) => v + 30)}
              className="w-full py-2.5 rounded-lg border border-[#E6E3DC] dark:border-[#2A2A2F] text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] bg-white dark:bg-[#18181B]"
            >
              โหลดเพิ่ม ({filteredCases.length - visibleCount} เรื่อง)
            </button>
          )}
        </>
      ) : (
        <WritingTutor initialSubTab="glossary" onOpenSection={onOpenSection} />
      )}
    </div>
  );
}
