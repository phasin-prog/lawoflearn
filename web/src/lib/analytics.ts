export interface AttemptLike {
  sectionId: string;
  correct: boolean;
}

export interface WeakSection {
  sectionId: string;
  wrong: number;
  total: number;
}

export interface AttemptStats {
  total: number;
  correctCount: number;
  /** 0..1 หรือ null ถ้ายังไม่มีข้อมูล */
  accuracy: number | null;
  weakSections: WeakSection[];
}

/** สรุปผลข้อสอบปรนัยเพื่อแสดงหัวข้อที่ยังไม่แม่น (PRD §4.5A / §4.7) */
export function aggregateAttempts(attempts: AttemptLike[]): AttemptStats {
  const bySection = new Map<string, WeakSection>();
  let correctCount = 0;

  for (const a of attempts) {
    if (a.correct) correctCount += 1;
    const entry = bySection.get(a.sectionId) ?? { sectionId: a.sectionId, wrong: 0, total: 0 };
    entry.total += 1;
    if (!a.correct) entry.wrong += 1;
    bySection.set(a.sectionId, entry);
  }

  const weakSections = [...bySection.values()]
    .filter((s) => s.wrong > 0)
    .sort((x, y) => y.wrong - x.wrong || y.total - x.total);

  return {
    total: attempts.length,
    correctCount,
    accuracy: attempts.length === 0 ? null : correctCount / attempts.length,
    weakSections
  };
}

export interface ProgressLike {
  sectionId: string;
  mastery: number;
  nextReviewAt?: number;
}

/** มาตราที่ถึงรอบทบทวนตาม SRS (ยังไม่แม่น หรือครบกำหนดแล้ว) */
export function dueSections(progress: ProgressLike[], now: number): string[] {
  return progress
    .filter((p) => p.mastery === 0 || (p.nextReviewAt ?? 0) <= now)
    .map((p) => p.sectionId);
}
