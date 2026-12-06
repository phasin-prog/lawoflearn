import Dexie, { type Table } from 'dexie';

export interface Bookmark {
  sectionId: string;
  code: string;
  section: string;
  createdAt: number;
}

export interface SectionNote {
  sectionId: string;
  content: string;
  updatedAt: number;
}

export interface StudyProgress {
  sectionId: string;
  mastery: number; // 0..3
  lastReviewedAt: number;
  intervalDays?: number;
  nextReviewAt?: number;
  reviewCount?: number;
}

export interface IracDraft {
  caseId: string;
  rule: string;
  application: string;
  conclusion: string;
  updatedAt: number;
}

export interface AppSetting {
  key: string;
  value: string;
}

export interface CaseReview {
  caseId: string;
  lastScore: number;
  verdictCorrect: boolean;
  wrongCount: number;
  intervalDays: number;
  nextReviewAt: number;
  lastReviewedAt: number;
}

class LawTutorDB extends Dexie {
  bookmarks!: Table<Bookmark, string>;
  notes!: Table<SectionNote, string>;
  studyProgress!: Table<StudyProgress, string>;
  iracDrafts!: Table<IracDraft, string>;
  settings!: Table<AppSetting, string>;
  caseReviews!: Table<CaseReview, string>;

  constructor() {
    super('ru_law_case_tutor_db');
    this.version(1).stores({
      bookmarks: 'sectionId, code, createdAt',
      notes: 'sectionId, updatedAt',
      studyProgress: 'sectionId, mastery, lastReviewedAt',
      iracDrafts: 'caseId, updatedAt',
      settings: 'key'
    });
    this.version(2).stores({
      bookmarks: 'sectionId, code, createdAt',
      notes: 'sectionId, updatedAt',
      studyProgress: 'sectionId, mastery, lastReviewedAt, nextReviewAt',
      iracDrafts: 'caseId, updatedAt',
      settings: 'key'
    });
    this.version(3).stores({
      bookmarks: 'sectionId, code, createdAt',
      notes: 'sectionId, updatedAt',
      studyProgress: 'sectionId, mastery, lastReviewedAt, nextReviewAt',
      iracDrafts: 'caseId, updatedAt',
      settings: 'key',
      caseReviews: 'caseId, lastScore, nextReviewAt, wrongCount'
    });
  }
}

export const db = new LawTutorDB();

export async function recordStudyReview(
  sectionId: string,
  quality: 'again' | 'good' | 'easy'
): Promise<StudyProgress> {
  const existing = await db.studyProgress.get(sectionId);
  const prevInterval = existing?.intervalDays ?? 0;
  const prevCount = existing?.reviewCount ?? 0;

  let nextInterval = 1;
  let mastery = 1;

  if (quality === 'again') {
    nextInterval = 0;
    mastery = 0;
  } else if (quality === 'good') {
    nextInterval = prevInterval <= 0 ? 1 : prevInterval === 1 ? 3 : Math.min(30, prevInterval * 2);
    mastery = nextInterval >= 7 ? 3 : 2;
  } else {
    nextInterval = prevInterval <= 0 ? 3 : Math.min(45, prevInterval * 3);
    mastery = 3;
  }

  const now = Date.now();
  const entry: StudyProgress = {
    sectionId,
    mastery,
    lastReviewedAt: now,
    intervalDays: nextInterval,
    nextReviewAt: now + nextInterval * 24 * 60 * 60 * 1000,
    reviewCount: prevCount + 1
  };
  await db.studyProgress.put(entry);
  return entry;
}

export async function recordCaseReview(
  caseId: string,
  score: number,
  verdictCorrect: boolean
): Promise<CaseReview> {
  const existing = await db.caseReviews.get(caseId);
  const now = Date.now();
  const passed = verdictCorrect && score >= 7;
  const intervalDays = passed
    ? existing?.intervalDays && existing.intervalDays > 0
      ? Math.min(30, existing.intervalDays * 2)
      : 3
    : 0;
  const wrongCount = passed ? existing?.wrongCount ?? 0 : (existing?.wrongCount ?? 0) + 1;
  const entry: CaseReview = {
    caseId,
    lastScore: score,
    verdictCorrect,
    wrongCount,
    intervalDays,
    nextReviewAt: now + intervalDays * 24 * 60 * 60 * 1000,
    lastReviewedAt: now
  };
  await db.caseReviews.put(entry);
  return entry;
}

export async function getDueWeakCaseIds(): Promise<string[]> {
  const now = Date.now();
  const all = await db.caseReviews.toArray();
  return all
    .filter((r) => !r.verdictCorrect || r.lastScore < 7 || r.nextReviewAt <= now)
    .sort((a, b) => a.lastScore - b.lastScore || a.nextReviewAt - b.nextReviewAt)
    .map((r) => r.caseId);
}

export async function exportBackupJSON(): Promise<string> {
  const [bookmarks, notes, studyProgress, iracDrafts, settings, caseReviews] = await Promise.all([
    db.bookmarks.toArray(),
    db.notes.toArray(),
    db.studyProgress.toArray(),
    db.iracDrafts.toArray(),
    db.settings.toArray(),
    db.caseReviews.toArray()
  ]);
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      app: 'ru-law-case-tutor',
      version: 2,
      data: { bookmarks, notes, studyProgress, iracDrafts, settings, caseReviews }
    },
    null,
    2
  );
}

export async function importBackupJSON(jsonText: string): Promise<void> {
  const parsed = JSON.parse(jsonText);
  const d = parsed?.data;
  if (!d) throw new Error('ไฟล์สำรองข้อมูลไม่ถูกต้อง');
  await db.transaction(
    'rw',
    [db.bookmarks, db.notes, db.studyProgress, db.iracDrafts, db.settings, db.caseReviews],
    async () => {
      if (Array.isArray(d.bookmarks)) await db.bookmarks.bulkPut(d.bookmarks);
      if (Array.isArray(d.notes)) await db.notes.bulkPut(d.notes);
      if (Array.isArray(d.studyProgress)) await db.studyProgress.bulkPut(d.studyProgress);
      if (Array.isArray(d.iracDrafts)) await db.iracDrafts.bulkPut(d.iracDrafts);
      if (Array.isArray(d.settings)) await db.settings.bulkPut(d.settings);
      if (Array.isArray(d.caseReviews)) await db.caseReviews.bulkPut(d.caseReviews);
    }
  );
}
