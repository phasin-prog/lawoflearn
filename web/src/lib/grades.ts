/**
 * ระบบบันทึกเกรดและคำนวณเกรดเฉลี่ย (ทั้งหมดในเครื่อง)
 * เกณฑ์แต้มต่อหน่วยกิตตามตัวอักษรของมหาวิทยาลัยรามคำแหง:
 * A=4.0, B+=3.5, B=3.0, C+=2.5, C=2.0, D+=1.5, D=1.0, F=0
 * I (รอผลการเรียน) และ W (ถอนรายวิชา) ไม่นับในเกรดเฉลี่ยและไม่นับเป็นหน่วยกิตที่ผ่าน
 */
export const GRADE_POINTS: Record<string, number> = {
  A: 4.0,
  'B+': 3.5,
  B: 3.0,
  'C+': 2.5,
  C: 2.0,
  'D+': 1.5,
  D: 1.0,
  F: 0
};

export const GRADE_OPTIONS = [...Object.keys(GRADE_POINTS), 'I', 'W'] as const;

export interface GradeRecordLike {
  courseCode: string;
  credits: number;
  grade: string;
  termLabel: string;
}

export interface GpaSummary {
  gpa: number | null;
  countedCredits: number;
  earnedCredits: number;
  byTerm: { termLabel: string; gpa: number | null; countedCredits: number; earnedCredits: number }[];
}

function summarize(records: GradeRecordLike[]): { gpa: number | null; counted: number; earned: number } {
  let points = 0;
  let counted = 0;
  let earned = 0;
  for (const r of records) {
    const point = GRADE_POINTS[r.grade];
    if (point === undefined) continue; // I / W ไม่นับ
    counted += r.credits;
    points += point * r.credits;
    if (point > 0) earned += r.credits;
  }
  return { gpa: counted === 0 ? null : points / counted, counted, earned };
}

/** สรุปเกรดเฉลี่ยรวมและแยกตามภาคเรียน/ปีการศึกษา (termLabel) */
export function computeGpa(records: GradeRecordLike[]): GpaSummary {
  const overall = summarize(records);

  const termMap = new Map<string, GradeRecordLike[]>();
  for (const r of records) {
    const list = termMap.get(r.termLabel) ?? [];
    list.push(r);
    termMap.set(r.termLabel, list);
  }

  return {
    gpa: overall.gpa,
    countedCredits: overall.counted,
    earnedCredits: overall.earned,
    byTerm: [...termMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([termLabel, list]) => {
        const s = summarize(list);
        return { termLabel, gpa: s.gpa, countedCredits: s.counted, earnedCredits: s.earned };
      })
  };
}

export function formatGpa(gpa: number | null): string {
  return gpa === null ? 'ยังไม่มีข้อมูล' : gpa.toFixed(2);
}
