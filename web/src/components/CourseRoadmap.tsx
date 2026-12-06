import { BookOpen, CheckCircle2, Flame, Scale } from 'lucide-react';
import type { RUCourse } from '../types';

interface CourseRoadmapProps {
  courses: RUCourse[];
  masteredIds: Set<string>;
  onOpenSection: (sectionId: string) => void;
  onFilterCasesByCourse: (courseCode: string) => void;
}

export function CourseRoadmap({
  courses,
  masteredIds,
  onOpenSection,
  onFilterCasesByCourse
}: CourseRoadmapProps) {
  const groupedByYear = [1, 2, 3].map((year) => ({
    year,
    items: courses.filter((c) => c.year === year)
  }));

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-gradient-to-br from-blue-900 to-indigo-800 p-4 text-white shadow-md">
        <div className="flex items-center gap-2 text-amber-300 text-xs font-semibold uppercase tracking-wider">
          <Scale className="w-4 h-4" />
          <span>Pre-Degree นิติศาสตร์ ม.รามคำแหง</span>
        </div>
        <h2 className="mt-1 text-lg font-bold">แผนที่คอร์สติวเชื่อมคลังงานคดี</h2>
        <p className="mt-1 text-xs text-blue-100 leading-relaxed">
          เรียนทีละวิชาตามลำดับชั้นปี กดที่รหัสมาตราสำคัญเพื่ออ่านตัวบท พร้อมดูตัวอย่างภาษากฎหมายจากงานคดีจริง
        </p>
      </div>

      {groupedByYear.map(({ year, items }) => (
        <section key={year} className="space-y-3">
          <h3 className="text-sm font-bold text-slate-600 dark:text-slate-300 px-1">
            ชั้นปีที่ {year}
          </h3>
          <div className="space-y-3">
            {items.map((course) => {
              const hotCount = course.hotSections.length;
              const masteredCount = course.hotSections.filter((id) => masteredIds.has(id)).length;
              const pct = hotCount > 0 ? Math.round((masteredCount / hotCount) * 100) : 0;

              return (
                <div
                  key={course.code}
                  className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center rounded-lg bg-blue-100 dark:bg-blue-900/50 px-2 py-0.5 text-xs font-bold text-blue-800 dark:text-blue-200">
                          {course.code}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          เทอม {course.semester} • {course.credits} หน่วยกิต
                        </span>
                      </div>
                      <h4 className="mt-1.5 text-base font-bold text-slate-900 dark:text-white">
                        {course.title}
                      </h4>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {course.description}
                      </p>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        ท่องมาตราหลักแล้ว {masteredCount}/{hotCount}
                      </span>
                      <span className="font-semibold text-blue-700 dark:text-blue-300">{pct}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Hot sections */}
                  <div className="mt-3">
                    <div className="flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-400 mb-1.5">
                      <Flame className="w-3.5 h-3.5" />
                      <span>มาตราออกสอบบ่อย:</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {course.hotSections.slice(0, 10).map((secId) => {
                        const [, secNum] = secId.split('-');
                        const done = masteredIds.has(secId);
                        return (
                          <button
                            key={secId}
                            onClick={() => onOpenSection(secId)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition ${
                              done
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-800 dark:bg-emerald-900/30 dark:border-emerald-700 dark:text-emerald-200'
                                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-blue-50 hover:border-blue-300 dark:bg-slate-700/60 dark:border-slate-600 dark:text-slate-200'
                            }`}
                          >
                            ม.{secNum}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Footer action */}
                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">
                      ตัวบท {course.linkedSectionsCount} มาตรา • งานคดี {course.linkedCasesCount} เรื่อง
                    </span>
                    <button
                      onClick={() => onFilterCasesByCourse(course.code)}
                      className="inline-flex items-center gap-1 font-semibold text-blue-700 dark:text-blue-300 hover:underline"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      ดูตัวอย่างคดีจริง
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
