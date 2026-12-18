import type { StudyProgress } from './db';

/**
 * หลักจิตวิทยาการเรียนรู้ (100% Offline / Zero-API):
 * 1. SM-2 Spaced Repetition (Wozniak) · คำนวณรอบทบทวนแบบปรับตามความยากง่ายรายมาตรา
 * 2. Ebbinghaus Forgetting Curve · ประเมินความคงทนของความจำ R(t) = e^(-t/S)
 * 3. Active Recall / Cloze Deletion (Testing Effect · Roediger & Karpicke)
 * 4. Study Consistency & Streak Tracking · เสริมแรงสม่ำเสมอโดยไม่ใช้ Gamification ฉูดฉาด
 */

export type ReviewQuality = 'again' | 'hard' | 'good' | 'easy';

export interface Sm2Result {
  mastery: number;
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  lapses: number;
  nextReviewAt: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function computeSm2Next(
  existing: StudyProgress | undefined,
  quality: ReviewQuality,
  now: number = Date.now()
): Sm2Result {
  const prevEf = existing?.easeFactor ?? 2.5;
  const prevReps = existing?.repetitions ?? (existing && existing.mastery >= 1 ? 1 : 0);
  const prevInterval = existing?.intervalDays ?? 0;
  const prevLapses = existing?.lapses ?? 0;

  const q = quality === 'again' ? 1 : quality === 'hard' ? 3 : quality === 'good' ? 4 : 5;

  let easeFactor = prevEf + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  if (easeFactor < 1.3) easeFactor = 1.3;
  if (easeFactor > 3.0) easeFactor = 3.0;
  easeFactor = Math.round(easeFactor * 100) / 100;

  let repetitions = prevReps;
  let intervalDays = prevInterval;
  let lapses = prevLapses;

  if (quality === 'again') {
    repetitions = 0;
    intervalDays = 0;
    lapses = prevLapses + 1;
  } else if (quality === 'hard') {
    repetitions = Math.max(1, prevReps);
    intervalDays = prevInterval <= 0 ? 1 : Math.max(1, Math.round(prevInterval * 1.2));
  } else if (quality === 'good') {
    repetitions = prevReps + 1;
    if (repetitions === 1) intervalDays = 1;
    else if (repetitions === 2) intervalDays = 4;
    else intervalDays = Math.min(60, Math.round(Math.max(1, prevInterval) * easeFactor));
  } else {
    // easy
    repetitions = prevReps + 1;
    if (repetitions === 1) intervalDays = 4;
    else if (repetitions === 2) intervalDays = 7;
    else intervalDays = Math.min(90, Math.round(Math.max(2, prevInterval) * easeFactor * 1.3));
  }

  let mastery = 0;
  if (quality === 'again') {
    mastery = 0;
  } else if (intervalDays >= 14 || (quality === 'easy' && repetitions >= 2)) {
    mastery = 3;
  } else if (intervalDays >= 3) {
    mastery = 2;
  } else {
    mastery = 1;
  }

  return {
    mastery,
    intervalDays,
    easeFactor,
    repetitions,
    lapses,
    nextReviewAt: now + intervalDays * DAY_MS
  };
}

export function formatIntervalLabel(days: number): string {
  if (days <= 0) return 'วันนี้';
  if (days === 1) return '1 วัน';
  if (days < 30) return `${days} วัน`;
  const months = Math.round(days / 30);
  return `${months} เดือน`;
}

export function previewSm2Intervals(existing?: StudyProgress): Record<ReviewQuality, string> {
  const now = Date.now();
  return {
    again: formatIntervalLabel(computeSm2Next(existing, 'again', now).intervalDays),
    hard: formatIntervalLabel(computeSm2Next(existing, 'hard', now).intervalDays),
    good: formatIntervalLabel(computeSm2Next(existing, 'good', now).intervalDays),
    easy: formatIntervalLabel(computeSm2Next(existing, 'easy', now).intervalDays)
  };
}

/**
 * Ebbinghaus Forgetting Curve: R(t) = e^(-t / S)
 * คืนค่าเปอร์เซ็นต์ความจำที่คาดว่ายังหลงเหลืออยู่ (0..100)
 */
export function estimateRetention(progress: StudyProgress, now: number = Date.now()): number {
  if (progress.mastery === 0) return 15;
  const elapsedDays = Math.max(0, (now - progress.lastReviewedAt) / DAY_MS);
  const ef = progress.easeFactor ?? 2.5;
  const baseInterval = Math.max(1, progress.intervalDays ?? (progress.mastery >= 3 ? 14 : 3));
  const stability = Math.max(1, baseInterval * (ef / 2.0));
  const retention = Math.exp(-elapsedDays / stability) * 100;
  return Math.max(5, Math.min(100, Math.round(retention)));
}

export function getRetentionBand(pct: number): {
  label: string;
  tone: 'strong' | 'fading' | 'urgent';
} {
  if (pct >= 80) return { label: 'ความจำแข็งแรง', tone: 'strong' };
  if (pct >= 50) return { label: 'เริ่มจาง ควรทวน', tone: 'fading' };
  return { label: 'ใกล้ลืม ทวนด่วน', tone: 'urgent' };
}

export const KEY_LEGAL_TERMS = [
  'โดยความสงบ',
  'โดยเปิดเผย',
  'ด้วยเจตนาเป็นเจ้าของ',
  'จงใจหรือประมาทเลินเล่อ',
  'โดยผิดกฎหมาย',
  'ค่าสินไหมทดแทน',
  'โดยสุจริตและเสียค่าตอบแทน',
  'โดยสุจริต',
  'โดยทุจริต',
  'เจตนาลวง',
  'นิติกรรมอำพราง',
  'การแสดงเจตนา',
  'สำคัญผิดในสาระสำคัญ',
  'ฉ้อฉล',
  'ข่มขู่',
  'โมฆะ',
  'โมฆียะ',
  'ผิดนัด',
  'สิทธิเรียกร้อง',
  'อายุความ',
  'ครอบครองปรปักษ์',
  'ป้องกันโดยชอบด้วยกฎหมาย',
  'กระทำความผิดโดยจำเป็น',
  'กระทำโดยเจตนา',
  'กระทำโดยประมาท',
  'พยายามกระทำความผิด',
  'ตัวการ',
  'ผู้ใช้',
  'ผู้สนับสนุน',
  'บรรดามี',
  'ฟ้องซ้ำ',
  'ฟ้องซ้อน',
  'ดำเนินกระบวนพิจารณาซ้ำ',
  'อำนาจฟ้อง',
  'เขตอำนาจศาล',
  'หมายจับ',
  'หมายค้น',
  'คำให้การรับสารภาพ',
  'พยานหลักฐาน',
  'รับฟังไม่ได้'
];

export interface ClozeSegment {
  text: string;
  isBlank: boolean;
  blankIndex: number;
}

/**
 * แยกตัวบทเป็นชิ้นข้อความ + ช่องว่างสำหรับ Active Recall
 * ใช้ได้ทั้งกับคำสำคัญทางกฎหมายมาตรฐาน และคำสำคัญเฉพาะจาก SectionGuide
 */
export function buildInteractiveCloze(text: string, extraTerms: string[] = []): ClozeSegment[] {
  const candidates = [...new Set([...extraTerms, ...KEY_LEGAL_TERMS])]
    .filter((t) => t && t.trim().length >= 3 && text.includes(t.trim()))
    .sort((a, b) => b.length - a.length);

  if (candidates.length > 0) {
    const escaped = candidates.map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const regex = new RegExp(`(${escaped.join('|')})`, 'g');
    const parts = text.split(regex).filter((p) => p.length > 0);
    let blankIdx = 0;
    const segments: ClozeSegment[] = parts.map((part) => {
      if (candidates.includes(part)) {
        const seg: ClozeSegment = { text: part, isBlank: true, blankIndex: blankIdx };
        blankIdx += 1;
        return seg;
      }
      return { text: part, isBlank: false, blankIndex: -1 };
    });
    if (blankIdx > 0) return segments;
  }

  // Fallback: ซ่อนคำทุกๆ 5 คำ เพื่อให้ทดสอบความจำได้ทุกมาตรา
  // ใช้ Intl.Segmenter('th') เพราะข้อความกฎหมายไทยมักเขียนติดกันโดยไม่มีช่องว่าง
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter('th', { granularity: 'word' });
    let wordIdx = 0;
    let blankIdx = 0;
    const out: ClozeSegment[] = [];
    for (const seg of segmenter.segment(text)) {
      const isWord = seg.isWordLike;
      const idx = isWord ? wordIdx++ : -1;
      const shouldHide = isWord && idx > 1 && idx % 5 === 0 && seg.segment.trim().length >= 2;
      if (shouldHide) {
        out.push({ text: seg.segment, isBlank: true, blankIndex: blankIdx++ });
      } else {
        out.push({ text: seg.segment, isBlank: false, blankIndex: -1 });
      }
    }
    if (out.some((s) => s.isBlank)) return out;
  }

  const words = text.split(' ');
  let blankIdx = 0;
  return words.map((w, i) => {
    const shouldHide = i > 1 && i % 5 === 0 && w.length >= 2;
    const suffix = i < words.length - 1 ? ' ' : '';
    if (shouldHide) {
      const seg: ClozeSegment = { text: w, isBlank: true, blankIndex: blankIdx };
      blankIdx += 1;
      return seg;
    }
    return { text: w + suffix, isBlank: false, blankIndex: -1 };
  });
}

export function toLocalDateKey(ts: number = Date.now()): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function computeStudyStreak(timestamps: number[], now: number = Date.now()): {
  streakDays: number;
  activeToday: boolean;
} {
  if (timestamps.length === 0) return { streakDays: 0, activeToday: false };
  const dateSet = new Set(timestamps.map((t) => toLocalDateKey(t)));
  const todayKey = toLocalDateKey(now);
  const activeToday = dateSet.has(todayKey);

  let streak = 0;
  let cursor = new Date(now);
  if (!activeToday) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (dateSet.has(toLocalDateKey(cursor.getTime()))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return { streakDays: streak, activeToday };
}

export function daysUntilDate(dateStr: string, now: number = Date.now()): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return 0;
  const target = new Date(y, m - 1, d);
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / DAY_MS);
}
