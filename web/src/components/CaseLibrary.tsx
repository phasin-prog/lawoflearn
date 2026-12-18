import { useEffect, useState } from 'react';
import type { CaseEntry } from '../types';
import { loadCasesIndex } from '../lib/dataLoader';
import { formatSectionRef } from '../lib/lawLabels';
import { WritingTutor } from './WritingTutor';
import { handleTabListKeyDown } from '../lib/a11y';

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
      <div
        role="tablist"
        aria-label="หมวดคลังความรู้"
        onKeyDown={(e) =>
          handleTabListKeyDown(e, ['cases', 'phrases'] as const, subTab, setSubTab)
        }
        className="grid grid-cols-2 gap-1.5 rounded-lg bg-subtle p-1"
      >
        <button
          role="tab"
          aria-selected={subTab === 'cases'}
          tabIndex={subTab === 'cases' ? 0 : -1}
          onClick={() => setSubTab('cases')}
          className={`min-h-[36px] rounded-md py-2 text-xs font-semibold transition ${
            subTab === 'cases' ? 'bg-surface text-ink' : 'text-ink-muted'
          }`}
        >
          คลังงานคดี ({filteredCases.length})
        </button>
        <button
          role="tab"
          aria-selected={subTab === 'phrases'}
          tabIndex={subTab === 'phrases' ? 0 : -1}
          onClick={() => setSubTab('phrases')}
          className={`min-h-[36px] rounded-md py-2 text-xs font-semibold transition ${
            subTab === 'phrases' ? 'bg-surface text-ink' : 'text-ink-muted'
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
                  className={`min-h-[34px] shrink-0 px-3 py-1 rounded-md text-xs font-medium border ${
                    docTypeFilter === dt
                      ? 'bg-ink text-paper border-ink'
                      : 'bg-surface text-ink-secondary border-hairline'
                  }`}
                >
                  {dt === 'ALL' ? 'ทุกประเภท' : dt}
                </button>
              ))}
            </div>
            {courseFilter !== 'ALL' && (
              <div className="flex items-center justify-between rounded-lg border border-hairline bg-surface px-3 py-2 text-xs">
                <span className="font-semibold text-ink">วิชา: {courseFilter}</span>
                <button
                  onClick={() => setCourseFilter('ALL')}
                  className="inline-flex min-h-[32px] items-center text-accent font-semibold hover:underline"
                >
                  ล้างตัวกรอง
                </button>
              </div>
            )}
          </div>

          {filteredCases.length === 0 ? (
            <div className="rounded-xl border border-hairline bg-surface p-6 text-center space-y-2">
              <p className="text-xs text-ink-muted">ไม่พบงานคดีที่ตรงกับตัวกรองที่เลือก</p>
              <button
                onClick={() => {
                  setDocTypeFilter('ALL');
                  setCourseFilter('ALL');
                }}
                className="min-h-[34px] rounded-lg border border-hairline bg-paper px-3 py-1.5 text-xs font-semibold text-ink"
              >
                ล้างตัวกรองทั้งหมด
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredCases.slice(0, visibleCount).map((c) => (
                <article
                  key={c.id}
                  className="rounded-xl border border-hairline bg-surface p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-accent">{c.docType}</span>
                    <span className="text-ink-muted">{c.courses.slice(0, 2).join(' · ')}</span>
                  </div>

                  <h4 className="text-sm font-bold text-ink leading-snug">{c.title}</h4>

                  <p className="border-l-2 border-hairline pl-3 text-xs text-ink-secondary leading-relaxed">
                    {c.excerpts[0] || c.summary}
                  </p>

                  {c.sections.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {c.sections.slice(0, 8).map((secId) => (
                        <button
                          key={secId}
                          onClick={() => onOpenSection(secId)}
                          className="min-h-[32px] rounded-md border border-hairline bg-paper px-2.5 py-0.5 text-xs font-medium text-ink hover:border-accent"
                        >
                          {formatSectionRef(secId)}
                        </button>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}

          {filteredCases.length > visibleCount && (
            <button
              onClick={() => setVisibleCount((v) => v + 30)}
              className="min-h-[40px] w-full py-2.5 rounded-lg border border-hairline text-xs font-semibold text-ink bg-surface"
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
