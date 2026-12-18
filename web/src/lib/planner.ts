import type { RUCourse } from '../types';

export interface PlanItemLike {
  courseCode: string;
  year: number;
  semester: number;
}

/**
 * เป้าหมายหน่วยกิตอ้างอิงรายปีจากแผน 2+2 ปี (PRD §15: 48/44/30/18 รวม 140)
 * ใช้เทียบเคียงเท่านั้น · หน่วยกิตจริงคำนวณจากรายวิชาที่ผู้ใช้เลือกเสมอ
 * ต้องตรวจสอบกับหลักสูตร/ระเบียบฉบับใช้จริงก่อนใช้คำนวณสำเร็จการศึกษา
 */
export const PLAN_YEAR_TARGETS = [
  { year: 1, targetCredits: 48 },
  { year: 2, targetCredits: 44 },
  { year: 3, targetCredits: 30 },
  { year: 4, targetCredits: 18 }
];

export const PLAN_TOTAL_TARGET = PLAN_YEAR_TARGETS.reduce((s, y) => s + y.targetCredits, 0);

export interface PlanYearSummary {
  year: number;
  credits: number;
  courseCount: number;
  targetCredits: number;
  delta: number;
}

export interface PlanTotals {
  totalCredits: number;
  uniqueCourseCount: number;
  byYear: PlanYearSummary[];
  duplicateCourseCodes: string[];
  unknownCourseCodes: string[];
}

export function computePlanTotals(
  items: PlanItemLike[],
  coursesByCode: Record<string, Pick<RUCourse, 'credits'>>
): PlanTotals {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  const unknown = new Set<string>();
  const perYear = new Map<number, { credits: number; courseCount: number }>();

  for (const target of PLAN_YEAR_TARGETS) {
    perYear.set(target.year, { credits: 0, courseCount: 0 });
  }

  let totalCredits = 0;
  for (const item of items) {
    if (seen.has(item.courseCode)) {
      duplicates.add(item.courseCode);
      continue;
    }
    seen.add(item.courseCode);

    const course = coursesByCode[item.courseCode];
    if (!course) {
      unknown.add(item.courseCode);
      continue;
    }
    totalCredits += course.credits;
    const bucket = perYear.get(item.year) ?? { credits: 0, courseCount: 0 };
    bucket.credits += course.credits;
    bucket.courseCount += 1;
    perYear.set(item.year, bucket);
  }

  return {
    totalCredits,
    uniqueCourseCount: seen.size - unknown.size,
    byYear: PLAN_YEAR_TARGETS.map((t) => {
      const bucket = perYear.get(t.year) ?? { credits: 0, courseCount: 0 };
      return {
        year: t.year,
        credits: bucket.credits,
        courseCount: bucket.courseCount,
        targetCredits: t.targetCredits,
        delta: bucket.credits - t.targetCredits
      };
    }),
    duplicateCourseCodes: [...duplicates].sort(),
    unknownCourseCodes: [...unknown].sort()
  };
}

/** รายการสอบที่ยังไม่ถึงกำหนด เรียงใกล้สุดก่อน (สำหรับ Dashboard) */
export function upcomingExams<T extends { examDate?: number }>(
  items: T[],
  now: number,
  limit = 5
): T[] {
  return items
    .filter((i) => i.examDate !== undefined && i.examDate >= now)
    .sort((a, b) => (a.examDate ?? 0) - (b.examDate ?? 0))
    .slice(0, limit);
}
