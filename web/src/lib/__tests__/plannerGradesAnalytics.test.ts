import { describe, expect, it } from 'vitest';
import { computePlanTotals, upcomingExams } from '../planner';
import { computeGpa, formatGpa } from '../grades';
import { aggregateAttempts, dueSections } from '../analytics';

describe('planner', () => {
  it('computes totals, duplicates and unknown courses', () => {
    const courses = {
      LAW1101: { credits: 3 },
      LAW1102: { credits: 3 },
      LAW1103: { credits: 3 }
    };
    const items = [
      { courseCode: 'LAW1101', year: 1, semester: 1 },
      { courseCode: 'LAW1102', year: 1, semester: 2 },
      { courseCode: 'LAW1101', year: 1, semester: 2 }, // duplicate
      { courseCode: 'LAW9999', year: 2, semester: 1 } // unknown
    ];
    const res = computePlanTotals(items, courses);
    expect(res.totalCredits).toBe(6);
    expect(res.uniqueCourseCount).toBe(2);
    expect(res.duplicateCourseCodes).toEqual(['LAW1101']);
    expect(res.unknownCourseCodes).toEqual(['LAW9999']);
    expect(res.byYear[0]).toMatchObject({ year: 1, credits: 6, courseCount: 2, targetCredits: 48 });
  });

  it('lists upcoming exams sorted by date', () => {
    const now = 1000;
    const items = [
      { id: 'c', examDate: 5000 },
      { id: 'a', examDate: 2000 },
      { id: 'past', examDate: 500 },
      { id: 'b', examDate: 3000 },
      { id: 'none' }
    ];
    expect(upcomingExams(items, now, 2).map((i) => i.id)).toEqual(['a', 'b']);
  });
});

describe('grades', () => {
  it('computes GPA excluding I and W and counts earned credits', () => {
    const res = computeGpa([
      { courseCode: 'A', credits: 3, grade: 'A', termLabel: '1/2569' },
      { courseCode: 'B', credits: 3, grade: 'C+', termLabel: '1/2569' },
      { courseCode: 'C', credits: 3, grade: 'F', termLabel: '1/2569' },
      { courseCode: 'D', credits: 3, grade: 'W', termLabel: '2/2569' }
    ]);
    // (4*3 + 2.5*3 + 0*3) / 9 = 2.1667
    expect(res.gpa).toBeCloseTo(6.5 / 3, 5);
    expect(res.countedCredits).toBe(9);
    expect(res.earnedCredits).toBe(6);
    expect(res.byTerm).toHaveLength(2);
    expect(res.byTerm[0].termLabel).toBe('1/2569');
  });

  it('returns null GPA for empty or only I/W records', () => {
    expect(computeGpa([]).gpa).toBeNull();
    expect(computeGpa([{ courseCode: 'A', credits: 3, grade: 'I', termLabel: '1' }]).gpa).toBeNull();
    expect(formatGpa(null)).toBe('ยังไม่มีข้อมูล');
    expect(formatGpa(3.5)).toBe('3.50');
  });
});

describe('analytics', () => {
  it('aggregates attempts and weak sections', () => {
    const res = aggregateAttempts([
      { sectionId: 'ccc-1', correct: true },
      { sectionId: 'ccc-2', correct: false },
      { sectionId: 'ccc-2', correct: false },
      { sectionId: 'ccc-1', correct: false }
    ]);
    expect(res.total).toBe(4);
    expect(res.correctCount).toBe(1);
    expect(res.accuracy).toBeCloseTo(0.25);
    expect(res.weakSections[0]).toEqual({ sectionId: 'ccc-2', wrong: 2, total: 2 });
    expect(res.weakSections[1]).toEqual({ sectionId: 'ccc-1', wrong: 1, total: 2 });
  });

  it('returns null accuracy when no attempts', () => {
    expect(aggregateAttempts([]).accuracy).toBeNull();
  });

  it('lists due sections', () => {
    const now = 10_000;
    expect(
      dueSections(
        [
          { sectionId: 'a', mastery: 0 },
          { sectionId: 'b', mastery: 2, nextReviewAt: now - 1 },
          { sectionId: 'c', mastery: 3, nextReviewAt: now + 1000 },
          { sectionId: 'd', mastery: 2 }
        ],
        now
      )
    ).toEqual(['a', 'b', 'd']);
  });
});
