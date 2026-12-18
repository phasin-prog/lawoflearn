import { describe, expect, it } from 'vitest';
import {
  buildInteractiveCloze,
  computeSm2Next,
  computeStudyStreak,
  daysUntilDate,
  estimateRetention,
  formatIntervalLabel,
  getRetentionBand
} from '../learningEngine';
import { normalizeDigits } from '../search';

describe('computeSm2Next', () => {
  const now = new Date('2026-01-01T00:00:00Z').getTime();

  it('easy on a new section schedules 4 days and mastery 1..2', () => {
    const res = computeSm2Next(undefined, 'easy', now);
    expect(res.intervalDays).toBe(4);
    expect(res.repetitions).toBe(1);
    expect(res.nextReviewAt).toBe(now + 4 * 24 * 60 * 60 * 1000);
  });

  it('again resets repetitions and increments lapses', () => {
    const prev = computeSm2Next(undefined, 'good', now);
    const res = computeSm2Next({ ...prev, sectionId: 'ccc-1', lastReviewedAt: now }, 'again', now);
    expect(res.repetitions).toBe(0);
    expect(res.intervalDays).toBe(0);
    expect(res.lapses).toBe(1);
    expect(res.mastery).toBe(0);
  });

  it('keeps ease factor within 1.3..3.0', () => {
    let state = computeSm2Next(undefined, 'again', now);
    for (let i = 0; i < 20; i++) {
      state = computeSm2Next(
        { ...state, sectionId: 'ccc-1', lastReviewedAt: now },
        'again',
        now
      );
    }
    expect(state.easeFactor).toBeGreaterThanOrEqual(1.3);
    expect(state.easeFactor).toBeLessThanOrEqual(3.0);
  });

  it('caps long intervals', () => {
    let state = computeSm2Next(undefined, 'easy', now);
    for (let i = 0; i < 20; i++) {
      state = computeSm2Next(
        { ...state, sectionId: 'ccc-1', lastReviewedAt: now },
        'easy',
        now
      );
    }
    expect(state.intervalDays).toBeLessThanOrEqual(90);
  });
});

describe('retention helpers', () => {
  it('returns 15 for mastery 0 and clamps to 5..100', () => {
    const base = {
      sectionId: 'ccc-1',
      mastery: 0,
      lastReviewedAt: 0
    };
    expect(estimateRetention(base, 1000)).toBe(15);
    const fresh = {
      sectionId: 'ccc-1',
      mastery: 3,
      lastReviewedAt: 1000,
      intervalDays: 14,
      easeFactor: 2.5
    };
    expect(estimateRetention(fresh, 1000)).toBe(100);
    expect(estimateRetention(fresh, 1000 + 365 * 24 * 60 * 60 * 1000)).toBe(5);
  });

  it('labels retention bands', () => {
    expect(getRetentionBand(85).tone).toBe('strong');
    expect(getRetentionBand(60).tone).toBe('fading');
    expect(getRetentionBand(20).tone).toBe('urgent');
  });

  it('formats intervals', () => {
    expect(formatIntervalLabel(0)).toBe('วันนี้');
    expect(formatIntervalLabel(1)).toBe('1 วัน');
    expect(formatIntervalLabel(45)).toBe('2 เดือน');
  });
});

describe('cloze builder', () => {
  it('blanks legal key terms when present', () => {
    const segs = buildInteractiveCloze('ผู้ครอบครองโดยสงบและโดยเปิดเผยด้วยเจตนาเป็นเจ้าของ');
    const blanks = segs.filter((s) => s.isBlank);
    expect(blanks.length).toBeGreaterThan(0);
    expect(blanks.map((b) => b.text)).toContain('โดยเปิดเผย');
  });

  it('falls back to blanking every 5th word for plain text', () => {
    const segs = buildInteractiveCloze('หนึ่ง สอง สาม สี่ ห้า หก เจ็ด แปด เก้า สิบ');
    expect(segs.some((s) => s.isBlank)).toBe(true);
  });
});

describe('streak and dates', () => {
  it('counts consecutive days and activeToday', () => {
    const now = new Date(2026, 0, 3, 12).getTime();
    const ts = [
      new Date(2026, 0, 1, 9).getTime(),
      new Date(2026, 0, 2, 9).getTime(),
      new Date(2026, 0, 3, 9).getTime()
    ];
    expect(computeStudyStreak(ts, now)).toEqual({ streakDays: 3, activeToday: true });
    const withoutToday = computeStudyStreak(ts.slice(0, 2), now);
    expect(withoutToday).toEqual({ streakDays: 2, activeToday: false });
  });

  it('computes days until date', () => {
    const now = new Date(2026, 0, 1, 15).getTime();
    expect(daysUntilDate('2026-01-05', now)).toBe(4);
    expect(daysUntilDate('bad', now)).toBe(0);
  });

  it('normalizes Thai digits', () => {
    expect(normalizeDigits('มาตรา ๑๔๗๐')).toBe('มาตรา 1470');
  });
});
