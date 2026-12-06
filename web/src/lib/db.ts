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

class LawTutorDB extends Dexie {
  bookmarks!: Table<Bookmark, string>;
  notes!: Table<SectionNote, string>;
  studyProgress!: Table<StudyProgress, string>;
  iracDrafts!: Table<IracDraft, string>;
  settings!: Table<AppSetting, string>;

  constructor() {
    super('ru_law_case_tutor_db');
    this.version(1).stores({
      bookmarks: 'sectionId, code, createdAt',
      notes: 'sectionId, updatedAt',
      studyProgress: 'sectionId, mastery, lastReviewedAt',
      iracDrafts: 'caseId, updatedAt',
      settings: 'key'
    });
  }
}

export const db = new LawTutorDB();

export async function exportBackupJSON(): Promise<string> {
  const [bookmarks, notes, studyProgress, iracDrafts, settings] = await Promise.all([
    db.bookmarks.toArray(),
    db.notes.toArray(),
    db.studyProgress.toArray(),
    db.iracDrafts.toArray(),
    db.settings.toArray()
  ]);
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      app: 'ru-law-case-tutor',
      version: 1,
      data: { bookmarks, notes, studyProgress, iracDrafts, settings }
    },
    null,
    2
  );
}

export async function importBackupJSON(jsonText: string): Promise<void> {
  const parsed = JSON.parse(jsonText);
  const d = parsed?.data;
  if (!d) throw new Error('ไฟล์สำรองข้อมูลไม่ถูกต้อง');
  await db.transaction('rw', db.bookmarks, db.notes, db.studyProgress, db.iracDrafts, db.settings, async () => {
    if (Array.isArray(d.bookmarks)) await db.bookmarks.bulkPut(d.bookmarks);
    if (Array.isArray(d.notes)) await db.notes.bulkPut(d.notes);
    if (Array.isArray(d.studyProgress)) await db.studyProgress.bulkPut(d.studyProgress);
    if (Array.isArray(d.iracDrafts)) await db.iracDrafts.bulkPut(d.iracDrafts);
    if (Array.isArray(d.settings)) await db.settings.bulkPut(d.settings);
  });
}
