import { ArrowUpRight } from 'lucide-react';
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
    <div className="space-y-7">
      {/* Editorial Title Block */}
      <div className="border-b border-[#E6E3DC] dark:border-[#2A2A2F] pb-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8B1E24] dark:text-[#E06C75]">
          Ramkhamhaeng Pre-Degree
        </p>
        <h2 className="mt-1 text-xl font-bold tracking-tight text-[#18181B] dark:text-[#F4F4F5]">
          แผนการเรียนนิติศาสตร์
        </h2>
        <p className="mt-1 text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
          เลือกวิชาตามชั้นปีเพื่ออ่านมาตราหลักและเทียบดูตัวอย่างจากงานคดีจริง
        </p>
      </div>

      {groupedByYear.map(({ year, items }) => (
        <section key={year} className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA]">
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
                  className="rounded-xl border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] p-4 space-y-3"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs font-bold text-[#8B1E24] dark:text-[#E06C75]">
                        {course.code}
                      </span>
                      <span className="text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
                        เทอม {course.semester} · {course.credits} นก.
                      </span>
                    </div>
                    <span className="text-[11px] font-medium text-[#71717A] dark:text-[#A1A1AA]">
                      {masteredCount}/{hotCount} มาตรา ({pct}%)
                    </span>
                  </div>

                  <div>
                    <h4 className="text-sm font-bold text-[#18181B] dark:text-[#F4F4F5]">
                      {course.title}
                    </h4>
                    <p className="mt-1 text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                      {course.description}
                    </p>
                  </div>

                  {/* Thin Progress Bar */}
                  <div className="h-1 w-full rounded-full bg-[#F3F1EC] dark:bg-[#222226] overflow-hidden">
                    <div
                      className="h-full bg-[#8B1E24] dark:bg-[#E06C75] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  {/* Hot Sections */}
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {course.hotSections.slice(0, 10).map((secId) => {
                      const [, secNum] = secId.split('-');
                      const done = masteredIds.has(secId);
                      return (
                        <button
                          key={secId}
                          onClick={() => onOpenSection(secId)}
                          className={`px-2 py-1 rounded-md text-[11px] font-medium border transition ${
                            done
                              ? 'bg-[#18181B] text-white border-[#18181B] dark:bg-[#F4F4F5] dark:text-[#111113] dark:border-[#F4F4F5]'
                              : 'bg-[#FAF9F5] dark:bg-[#222226] border-[#E6E3DC] dark:border-[#2A2A2F] text-[#18181B] dark:text-[#F4F4F5] hover:border-[#8B1E24]'
                          }`}
                        >
                          ม.{secNum}
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-2.5 border-t border-[#E6E3DC] dark:border-[#2A2A2F] flex items-center justify-between text-[11px]">
                    <span className="text-[#71717A] dark:text-[#A1A1AA]">
                      {course.linkedSectionsCount} มาตรา · {course.linkedCasesCount} คดี
                    </span>
                    <button
                      onClick={() => onFilterCasesByCourse(course.code)}
                      className="inline-flex items-center gap-0.5 font-semibold text-[#8B1E24] dark:text-[#E06C75] hover:underline"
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
      ))}
    </div>
  );
}
