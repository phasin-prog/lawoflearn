import Dexie, { type Table } from 'dexie';
import { computeSm2Next, toLocalDateKey, type ReviewQuality } from './learningEngine';

export interface Bookmark {
  sectionId: string;
  code: string;
  section: string;
  createdAt: number;
  /** แท็กที่ผู้ใช้ติดให้มาตรานี้ (จัดกลุ่มบุ๊กมาร์กของตัวเอง) */
  tags?: string[];
}

/** รายวิชาที่ผู้ใช้สร้างเองในเครื่อง (Phase 1: Curriculum Management แบบออฟไลน์) */
export interface CustomCourse {
  code: string;
  title: string;
  subtitle: string;
  description: string;
  credits: number;
  year: number;
  semester: number;
  category: string;
  prerequisite: string;
  createdAt: number;
  updatedAt: number;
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
  easeFactor?: number;
  repetitions?: number;
  lapses?: number;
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

/** ผลการเรียนรายวิชาหนึ่งครั้ง (บันทึกเกรดและคำนวณเกรดเฉลี่ยในเครื่อง) */
export interface GradeRecord {
  id: string;
  courseCode: string;
  credits: number;
  grade: string; // A, B+, B, C+, C, D+, D, F, I, W
  termLabel: string; // เช่น "1/2569"
  createdAt: number;
}

/** รายการวิชาในแผนการเรียนของผู้ใช้ (Phase 1: Study Planner) */
export interface StudyPlanItem {
  id: string;
  courseCode: string;
  year: number;
  semester: number;
  examDate?: number;
  createdAt: number;
}

/** ผลการทำข้อสอบปรนัยหนึ่งข้อ (Phase 1/2: Exam System + Analytics) */
export interface ExamAttempt {
  id: string;
  sectionId: string;
  code: string;
  questionKind: string;
  correct: boolean;
  answeredAt: number;
}

/** ร่างวินิจฉัยหลายประเด็น (Phase 2: Legal Reasoning · Issue/Rule/Application/Conclusion) */
export interface ReasoningIssue {
  id: string;
  title: string;
  rule: string;
  application: string;
  conclusion: string;
}

export interface ReasoningDraft {
  id: string; // `${sourceType}:${sourceId}`
  sourceType: 'case' | 'deka';
  sourceId: string;
  title: string;
  issues: ReasoningIssue[];
  updatedAt: number;
}

/** พื้นที่ทำงานคดี (Phase 3: Practical Legal Workspace) · เก็บทั้งหมดในเครื่อง */
export interface TimelineEvent {
  id: string;
  date: number;
  kind: string;
  title: string;
  detail: string;
}

/** ไฟล์แนบที่เก็บในเครื่องทั้งหมด (เหนือ IndexedDB โดยตรง ไม่มีอัปโหลดไปเซิร์ฟเวอร์) */
export interface FileAttachment {
  fileName: string;
  mimeType: string;
  size: number;
  /** ข้อมูลไฟล์แบบ base64 (ไม่รวม data: prefix) */
  dataBase64: string;
  addedAt: number;
}

export interface EvidenceItem {
  id: string;
  name: string;
  kind: string;
  detail: string;
  date?: number;
  attachment?: FileAttachment;
}

export interface DraftDocument {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
  attachment?: FileAttachment;
}

export interface WorkspaceCase {
  id: string;
  title: string;
  refNo: string;
  court: string;
  docType: string;
  status: string;
  clientRole: string;
  opponent: string;
  deadlineAt?: number;
  linkedSections: string[];
  notes: string;
  timeline: TimelineEvent[];
  evidence: EvidenceItem[];
  documents: DraftDocument[];
  createdAt: number;
  updatedAt: number;
}

export interface ExamSchedule {
  id: string;
  courseCode: string;
  title: string;
  examDate: string; // YYYY-MM-DD
  note?: string;
  createdAt: number;
}

export type CoursePlanStatus = 'planned' | 'enrolled' | 'passed';

export interface CoursePlanItem {
  courseCode: string;
  status: CoursePlanStatus;
  updatedAt: number;
}

export interface StudySession {
  id?: number;
  dateKey: string; // YYYY-MM-DD
  minutes: number;
  mode: 'pomodoro' | 'review' | 'exam';
  courseCode?: string;
  completedAt: number;
}

class LawTutorDB extends Dexie {
  bookmarks!: Table<Bookmark, string>;
  notes!: Table<SectionNote, string>;
  studyProgress!: Table<StudyProgress, string>;
  iracDrafts!: Table<IracDraft, string>;
  settings!: Table<AppSetting, string>;
  caseReviews!: Table<CaseReview, string>;
  studyPlanItems!: Table<StudyPlanItem, string>;
  examAttempts!: Table<ExamAttempt, string>;
  reasoningDrafts!: Table<ReasoningDraft, string>;
  workspaceCases!: Table<WorkspaceCase, string>;
  examSchedules!: Table<ExamSchedule, string>;
  customCourses!: Table<CustomCourse, string>;
  gradeRecords!: Table<GradeRecord, string>;
  coursePlans!: Table<CoursePlanItem, string>;
  studySessions!: Table<StudySession, number>;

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
    // v4 (Law for Learn ทุกเฟส แบบออฟไลน์): แผนเรียน, ตารางสอบ, สถานะวิชา, เซสชันอ่าน,
    // ผลข้อสอบปรนัย, ร่างวินิจฉัยหลายประเด็น, พื้นที่ทำงานคดี
    this.version(4).stores({
      bookmarks: 'sectionId, code, createdAt',
      notes: 'sectionId, updatedAt',
      studyProgress: 'sectionId, mastery, lastReviewedAt, nextReviewAt',
      iracDrafts: 'caseId, updatedAt',
      settings: 'key',
      caseReviews: 'caseId, lastScore, nextReviewAt, wrongCount',
      studyPlanItems: 'id, courseCode, year, semester, examDate',
      examAttempts: 'id, sectionId, code, answeredAt, correct',
      reasoningDrafts: 'id, updatedAt, sourceType',
      workspaceCases: 'id, updatedAt, status, deadlineAt',
      examSchedules: 'id, courseCode, examDate',
      coursePlans: 'courseCode, status, updatedAt',
      studySessions: '++id, dateKey, mode, completedAt'
    });
    // v5: รายวิชาเฉพาะของผู้ใช้ (CRUD ในเครื่อง) · แท็กบุ๊กมาร์กเก็บเป็นฟิลด์ในเรคอร์ดเดิม
    this.version(5).stores({
      bookmarks: 'sectionId, code, createdAt',
      notes: 'sectionId, updatedAt',
      studyProgress: 'sectionId, mastery, lastReviewedAt, nextReviewAt',
      iracDrafts: 'caseId, updatedAt',
      settings: 'key',
      caseReviews: 'caseId, lastScore, nextReviewAt, wrongCount',
      studyPlanItems: 'id, courseCode, year, semester, examDate',
      examAttempts: 'id, sectionId, code, answeredAt, correct',
      reasoningDrafts: 'id, updatedAt, sourceType',
      workspaceCases: 'id, updatedAt, status, deadlineAt',
      examSchedules: 'id, courseCode, examDate',
      customCourses: 'code, year, semester',
      coursePlans: 'courseCode, status, updatedAt',
      studySessions: '++id, dateKey, mode, completedAt'
    });
    // v6: บันทึกผลการเรียนรายวิชา (เกรดเฉลี่ยคำนวณในเครื่องที่ lib/grades.ts)
    this.version(6).stores({
      bookmarks: 'sectionId, code, createdAt',
      notes: 'sectionId, updatedAt',
      studyProgress: 'sectionId, mastery, lastReviewedAt, nextReviewAt',
      iracDrafts: 'caseId, updatedAt',
      settings: 'key',
      caseReviews: 'caseId, lastScore, nextReviewAt, wrongCount',
      studyPlanItems: 'id, courseCode, year, semester, examDate',
      examAttempts: 'id, sectionId, code, answeredAt, correct',
      reasoningDrafts: 'id, updatedAt, sourceType',
      workspaceCases: 'id, updatedAt, status, deadlineAt',
      examSchedules: 'id, courseCode, examDate',
      customCourses: 'code, year, semester',
      gradeRecords: 'id, courseCode, termLabel, grade',
      coursePlans: 'courseCode, status, updatedAt',
      studySessions: '++id, dateKey, mode, completedAt'
    });
  }
}

export const db = new LawTutorDB();

export async function recordStudyReview(
  sectionId: string,
  quality: ReviewQuality
): Promise<StudyProgress> {
  const existing = await db.studyProgress.get(sectionId);
  const prevCount = existing?.reviewCount ?? 0;
  const now = Date.now();
  const sm2 = computeSm2Next(existing, quality, now);

  const entry: StudyProgress = {
    sectionId,
    mastery: sm2.mastery,
    lastReviewedAt: now,
    intervalDays: sm2.intervalDays,
    nextReviewAt: sm2.nextReviewAt,
    reviewCount: prevCount + 1,
    easeFactor: sm2.easeFactor,
    repetitions: sm2.repetitions,
    lapses: sm2.lapses
  };
  await db.studyProgress.put(entry);
  return entry;
}

export async function recordStudySession(
  minutes: number,
  mode: StudySession['mode'],
  courseCode?: string
): Promise<void> {
  const now = Date.now();
  await db.studySessions.add({
    dateKey: toLocalDateKey(now),
    minutes: Math.max(1, Math.round(minutes)),
    mode,
    courseCode,
    completedAt: now
  });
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
  const [
    bookmarks,
    notes,
    studyProgress,
    iracDrafts,
    settings,
    caseReviews,
    examSchedules,
    coursePlans,
    studySessions,
    studyPlanItems,
    examAttempts,
    reasoningDrafts,
    workspaceCases,
    customCourses,
    gradeRecords
  ] = await Promise.all([
    db.bookmarks.toArray(),
    db.notes.toArray(),
    db.studyProgress.toArray(),
    db.iracDrafts.toArray(),
    db.settings.toArray(),
    db.caseReviews.toArray(),
    db.examSchedules.toArray(),
    db.coursePlans.toArray(),
    db.studySessions.toArray(),
    db.studyPlanItems.toArray(),
    db.examAttempts.toArray(),
    db.reasoningDrafts.toArray(),
    db.workspaceCases.toArray(),
    db.customCourses.toArray(),
    db.gradeRecords.toArray()
  ]);
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      app: 'ru-law-case-tutor',
      version: 6,
      data: {
        bookmarks,
        notes,
        studyProgress,
        iracDrafts,
        settings,
        caseReviews,
        examSchedules,
        coursePlans,
        studySessions,
        studyPlanItems,
        examAttempts,
        reasoningDrafts,
        workspaceCases,
        customCourses,
        gradeRecords
      }
    },
    null,
    2
  );
}

export async function importBackupJSON(jsonText: string): Promise<void> {
  const parsed = JSON.parse(jsonText);
  const d = parsed?.data;
  if (!d || typeof d !== 'object') throw new Error('ไฟล์สำรองข้อมูลไม่ถูกต้อง');
  if (parsed.app && parsed.app !== 'ru-law-case-tutor') {
    throw new Error('ไฟล์สำรองไม่ใช่ของแอปนี้');
  }
  if (typeof parsed.version === 'number' && parsed.version > 6) {
    throw new Error('ไฟล์สำรองมาจากเวอร์ชันที่ใหม่กว่า กรุณาอัปเดตแอปก่อน');
  }
  // กู้คืนแบบ snapshot: ล้างข้อมูลปัจจุบันทั้งหมดก่อน แล้วเขียนข้อมูลจากไฟล์สำรองใน transaction เดียว
  // หากผิดพลาดกลางทาง Dexie จะ rollback ให้อัตโนมัติ
  await db.transaction(
    'rw',
    [
      db.bookmarks,
      db.notes,
      db.studyProgress,
      db.iracDrafts,
      db.settings,
      db.caseReviews,
      db.examSchedules,
      db.coursePlans,
      db.studySessions,
      db.studyPlanItems,
      db.examAttempts,
      db.reasoningDrafts,
      db.workspaceCases,
      db.customCourses,
      db.gradeRecords
    ],
    async () => {
      await db.bookmarks.clear();
      await db.notes.clear();
      await db.studyProgress.clear();
      await db.iracDrafts.clear();
      await db.settings.clear();
      await db.caseReviews.clear();
      await db.examSchedules.clear();
      await db.coursePlans.clear();
      await db.studySessions.clear();
      await db.studyPlanItems.clear();
      await db.examAttempts.clear();
      await db.reasoningDrafts.clear();
      await db.workspaceCases.clear();
      await db.customCourses.clear();
      await db.gradeRecords.clear();

      if (Array.isArray(d.bookmarks)) await db.bookmarks.bulkPut(d.bookmarks);
      if (Array.isArray(d.notes)) await db.notes.bulkPut(d.notes);
      if (Array.isArray(d.studyProgress)) await db.studyProgress.bulkPut(d.studyProgress);
      if (Array.isArray(d.iracDrafts)) await db.iracDrafts.bulkPut(d.iracDrafts);
      if (Array.isArray(d.settings)) await db.settings.bulkPut(d.settings);
      if (Array.isArray(d.caseReviews)) await db.caseReviews.bulkPut(d.caseReviews);
      if (Array.isArray(d.examSchedules)) await db.examSchedules.bulkPut(d.examSchedules);
      if (Array.isArray(d.coursePlans)) await db.coursePlans.bulkPut(d.coursePlans);
      if (Array.isArray(d.studySessions)) await db.studySessions.bulkPut(d.studySessions);
      if (Array.isArray(d.studyPlanItems)) await db.studyPlanItems.bulkPut(d.studyPlanItems);
      if (Array.isArray(d.examAttempts)) await db.examAttempts.bulkPut(d.examAttempts);
      if (Array.isArray(d.reasoningDrafts)) await db.reasoningDrafts.bulkPut(d.reasoningDrafts);
      if (Array.isArray(d.workspaceCases)) await db.workspaceCases.bulkPut(d.workspaceCases);
      if (Array.isArray(d.customCourses)) await db.customCourses.bulkPut(d.customCourses);
      if (Array.isArray(d.gradeRecords)) await db.gradeRecords.bulkPut(d.gradeRecords);
    }
  );
}
