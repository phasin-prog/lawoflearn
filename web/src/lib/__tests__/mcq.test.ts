import { describe, expect, it } from 'vitest';
import type { LawSection } from '../../types';
import { generateMcqQuestions, hashSeed, mulberry32 } from '../mcq';

function makeSection(n: number): LawSection {
  return {
    id: `ccc-${n}`,
    code: 'ccc',
    section: String(n),
    sectionThai: String(n),
    text: `มาตรา ${n} บทบัญญัตินี้กล่าวถึงเนื้อหาสาระสำคัญทางกฎหมายในลำดับที่ ${n} เพื่อใช้ทดสอบการสร้างข้อสอบปรนัย`,
    hierarchy: [],
    relatedSections: [],
    ruCourses: [],
    isRepealed: false,
    caseCount: 0,
    shard: 'ccc-b1'
  };
}

describe('mcq generator', () => {
  it('is deterministic for same seed', () => {
    const sections = Array.from({ length: 10 }, (_, i) => makeSection(i + 1));
    const a = generateMcqQuestions(sections, { count: 4, seed: 'seed-1' });
    const b = generateMcqQuestions(sections, { count: 4, seed: 'seed-1' });
    expect(a.map((q) => q.id)).toEqual(b.map((q) => q.id));
    expect(a[0].options.map((o) => o.label)).toEqual(b[0].options.map((o) => o.label));
  });

  it('produces 4 options with one correct answer', () => {
    const sections = Array.from({ length: 10 }, (_, i) => makeSection(i + 1));
    const qs = generateMcqQuestions(sections, { count: 6, seed: 'seed-2' });
    expect(qs.length).toBe(6);
    for (const q of qs) {
      expect(q.options).toHaveLength(4);
      expect(q.options.filter((o) => o.isCorrect)).toHaveLength(1);
      expect(q.explanation.length).toBeGreaterThan(30);
    }
  });

  it('returns empty for too few eligible sections', () => {
    const qs = generateMcqQuestions([makeSection(1)], { count: 5, seed: 's' });
    expect(qs).toEqual([]);
  });

  it('rng stays in [0, 1)', () => {
    const rng = mulberry32(hashSeed('abc'));
    for (let i = 0; i < 100; i++) {
      const v = rng();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});
