import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { BarBranch, RUCourse } from '../types';
import { handleTabListKeyDown } from '../lib/a11y';

interface CourseRoadmapProps {
  courses: RUCourse[];
  barBranches?: BarBranch[];
  masteredIds: Set<string>;
  onOpenSection: (sectionId: string) => void;
  onFilterCasesByCourse: (courseCode: string) => void;
}

export function CourseRoadmap({
  courses,
  barBranches = [],
  masteredIds,
  onOpenSection,
  onFilterCasesByCourse
}: CourseRoadmapProps) {
  const [track, setTrack] = useState<'ru' | 'bar'>('ru');

  const groupedByYear = [1, 2, 3, 4].map((year) => ({
    year,
    items: courses.filter((c) => c.year === year)
  }));

  return (
    <div className="space-y-6">
      <div className="border-b border-hairline pb-4 space-y-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-ink">
            {track === 'ru'
              ? 'แผนการเรียนนิติศาสตร์ Pre-Degree ม.รามคำแหง'
              : 'แผนเตรียมสอบเนติบัณฑิตยสภา (4 ขา)'}
          </h2>
          <p className="mt-1 text-xs text-ink-secondary leading-relaxed">
            {track === 'ru'
              ? 'เลือกวิชาตามชั้นปีเพื่ออ่านมาตราหลักและเทียบดูตัวอย่างจากงานคดีจริง'
              : 'เจาะลึก 4 ขาเนติฯ พร้อม พ.ร.บ. เฉพาะ (พระธรรมนูญศาลฯ ล้มละลาย ศาลแขวง แรงงาน คอมพิวเตอร์)'}
          </p>
        </div>

        {barBranches.length > 0 && (
          <div
            role="tablist"
            aria-label="เลือกระดับหลักสูตร"
            onKeyDown={(e) => handleTabListKeyDown(e, ['ru', 'bar'] as const, track, setTrack)}
            className="grid grid-cols-2 gap-1.5 rounded-lg bg-subtle p-1"
          >
            <button
              role="tab"
              aria-selected={track === 'ru'}
              tabIndex={track === 'ru' ? 0 : -1}
              onClick={() => setTrack('ru')}
              className={`min-h-[36px] rounded-md py-1.5 text-xs font-semibold transition ${
                track === 'ru' ? 'bg-surface text-ink' : 'text-ink-muted'
              }`}
            >
              Pre-Degree ม.รามฯ
            </button>
            <button
              role="tab"
              aria-selected={track === 'bar'}
              tabIndex={track === 'bar' ? 0 : -1}
              onClick={() => setTrack('bar')}
              className={`min-h-[36px] rounded-md py-1.5 text-xs font-semibold transition ${
                track === 'bar' ? 'bg-surface text-ink' : 'text-ink-muted'
              }`}
            >
              เนติบัณฑิต (4 ขา)
            </button>
          </div>
        )}
      </div>

      {track === 'ru' ? (
        groupedByYear.map(({ year, items }) => (
          <section key={year} className="space-y-3">
            <h3 className="text-xs font-semibold tracking-wider text-ink-muted">
              ชั้นปีที่ {year}
            </h3>

            <div className="space-y-3">
              {items.map((course) => {
                const hotCount = course.hotSections.length;
                const masteredCount = course.hotSections.filter((id) => masteredIds.has(id)).length;
                const pct = hotCount > 0 ? Math.round((masteredCount / hotCount) * 100) : 0;

                return (
                  <article
                    key={course.code}
                    className="rounded-xl border border-hairline bg-surface p-4 space-y-3"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="flex items-baseline gap-2">
                        <span className="text-xs font-bold text-accent">{course.code}</span>
                        <span className="tabular-nums text-[11px] text-ink-muted">
                          เทอม {course.semester} · {course.credits} นก.
                        </span>
                      </div>
                      <span className="tabular-nums text-[11px] font-medium text-ink-muted">
                        {masteredCount}/{hotCount} มาตรา ({pct}%)
                      </span>
                    </div>

                    <div>
                      <h4 className="text-sm font-bold text-ink">{course.title}</h4>
                      <p className="mt-1 text-xs text-ink-secondary leading-relaxed">
                        {course.description}
                      </p>
                    </div>

                    <div className="h-1 w-full rounded-full bg-subtle overflow-hidden">
                      <div className="h-full bg-accent transition-all" style={{ width: `${pct}%` }} />
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {course.hotSections.slice(0, 10).map((secId) => {
                        const [, secNum] = secId.split('-');
                        const done = masteredIds.has(secId);
                        return (
                          <button
                            key={secId}
                            onClick={() => onOpenSection(secId)}
                            className={`min-h-[34px] px-2.5 py-1 rounded-md text-xs font-medium border transition ${
                              done
                                ? 'bg-ink text-paper border-ink'
                                : 'bg-paper border-hairline text-ink hover:border-accent'
                            }`}
                          >
                            ม.{secNum}
                          </button>
                        );
                      })}
                    </div>

                    <div className="pt-2.5 border-t border-hairline flex items-center justify-between text-xs">
                      <span className="tabular-nums text-ink-muted">
                        {course.linkedSectionsCount} มาตรา · {course.linkedCasesCount} คดี
                      </span>
                      <button
                        onClick={() => onFilterCasesByCourse(course.code)}
                        className="min-h-[34px] inline-flex items-center gap-0.5 font-semibold text-accent hover:underline"
                      >
                        ดูคดีตัวอย่าง
                        <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))
      ) : (
        <div className="space-y-3">
          {barBranches.map((branch) => {
            const hotCount = branch.hotSections.length;
            const masteredCount = branch.hotSections.filter((id) => masteredIds.has(id)).length;
            const pct = hotCount > 0 ? Math.round((masteredCount / hotCount) * 100) : 0;

            return (
              <article
                key={branch.code}
                className="rounded-xl border border-hairline bg-surface p-4 space-y-3"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-bold text-accent">{branch.code}</span>
                  <span className="tabular-nums text-[11px] font-medium text-ink-muted">
                    {masteredCount}/{hotCount} มาตรา ({pct}%)
                  </span>
                </div>

                <div>
                  <h4 className="text-sm font-bold text-ink">{branch.title}</h4>
                  <p className="mt-0.5 text-xs font-medium text-ink-muted">{branch.subtitle}</p>
                  <p className="mt-1.5 text-xs text-ink-secondary leading-relaxed">
                    {branch.description}
                  </p>
                </div>

                <div className="h-1 w-full rounded-full bg-subtle overflow-hidden">
                  <div className="h-full bg-accent transition-all" style={{ width: `${pct}%` }} />
                </div>

                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {branch.hotSections.map((secId) => {
                    const [c, secNum] = secId.split('-');
                    const done = masteredIds.has(secId);
                    return (
                      <button
                        key={secId}
                        onClick={() => onOpenSection(secId)}
                        className={`min-h-[34px] px-2.5 py-1 rounded-md text-xs font-medium border transition ${
                          done
                            ? 'bg-ink text-paper border-ink'
                            : 'bg-paper border-hairline text-ink hover:border-accent'
                        }`}
                      >
                        {c === 'ccc' || c === 'pc' || c === 'cpc' || c === 'ccp' ? `ม.${secNum}` : `${c} ม.${secNum}`}
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2.5 border-t border-hairline flex items-center justify-between text-xs">
                  <span className="tabular-nums text-ink-muted">
                    {branch.linkedSectionsCount} มาตรา · {branch.linkedCasesCount} คดี
                  </span>
                  <button
                    onClick={() => onFilterCasesByCourse(branch.courses[0] || 'ALL')}
                    className="min-h-[34px] inline-flex items-center gap-0.5 font-semibold text-accent hover:underline"
                  >
                    ดูคดีตัวอย่าง
                    <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
