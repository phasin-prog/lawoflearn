import { describe, expect, it } from 'vitest';
import {
  collectBookmarkTags,
  customCourseToRuCourse,
  draftToCustomCourse,
  normalizeTags,
  validateCustomCourse,
  type CustomCourseDraft
} from '../customCourses';
import {
  arrayBufferToBase64,
  attachmentDataUrl,
  caseCompleteness,
  daysUntil,
  formatFileSize,
  sortedTimeline,
  validateAttachmentMeta
} from '../workspace';
import type { WorkspaceCase } from '../db';

const baseDraft: CustomCourseDraft = {
  code: 'law9999',
  title: 'วิชาทดสอบ',
  subtitle: '',
  description: '',
  credits: 3,
  year: 1,
  semester: 1,
  category: 'เลือก',
  prerequisite: ''
};

describe('custom courses', () => {
  it('validates and normalizes draft', () => {
    expect(
      validateCustomCourse(baseDraft, {
        catalogCodes: ['LAW1101'],
        existingCustomCodes: [],
        editingCode: null
      })
    ).toEqual([]);
    const errors = validateCustomCourse(
      { ...baseDraft, code: 'LAW1101', credits: 99, year: 9, semester: 3 },
      { catalogCodes: ['LAW1101'], existingCustomCodes: [], editingCode: null }
    );
    expect(errors.length).toBeGreaterThanOrEqual(4);
  });

  it('converts draft to record and to RUCourse', () => {
    const record = draftToCustomCourse(baseDraft, null, 123);
    expect(record).not.toBeNull();
    expect(record!.code).toBe('LAW9999');
    expect(record!.createdAt).toBe(123);
    const course = customCourseToRuCourse(record!);
    expect(course.isCustom).toBe(true);
    expect(course.code).toBe('LAW9999');
  });

  it('normalizes and aggregates bookmark tags', () => {
    expect(normalizeTags('สอบ, สอบ , ด่วน,  สอบ, ')).toEqual(['สอบ', 'ด่วน']);
    expect(collectBookmarkTags([{ tags: ['a', 'b'] }, { tags: ['A'] }])).toEqual([
      { tag: 'a', count: 2 },
      { tag: 'b', count: 1 }
    ]);
  });
});

describe('workspace helpers', () => {
  it('validates attachment metadata size limit', () => {
    expect(validateAttachmentMeta({ name: 'a.pdf', type: 'application/pdf', size: 100 })).toBeNull();
    expect(validateAttachmentMeta({ name: '', type: '', size: 1 })).toContain('ไม่มีชื่อ');
    expect(
      validateAttachmentMeta({ name: 'big.pdf', type: 'application/pdf', size: 5 * 1024 * 1024 })
    ).toContain('ใหญ่เกินไป');
  });

  it('converts buffer to base64 and data url', () => {
    const b64 = arrayBufferToBase64(new Uint8Array([72, 105]).buffer);
    expect(b64).toBe('SGk=');
    expect(
      attachmentDataUrl({
        fileName: 'a.txt',
        mimeType: 'text/plain',
        size: 2,
        dataBase64: b64,
        addedAt: 1
      })
    ).toBe('data:text/plain;base64,SGk=');
  });

  it('computes deadline days, timeline order, file size and completeness', () => {
    expect(daysUntil(10_000 + 24 * 60 * 60 * 1000, 10_000)).toBe(1);
    expect(daysUntil(10_000 - 1, 10_000)).toBe(0);
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2.0 KB');
    expect(formatFileSize(2 * 1024 * 1024)).toBe('2.00 MB');
    const events = [
      { id: '2', date: 20, kind: 'x', title: '', detail: '' },
      { id: '1', date: 10, kind: 'x', title: '', detail: '' }
    ];
    expect(sortedTimeline(events).map((e) => e.id)).toEqual(['1', '2']);
    const ws: WorkspaceCase = {
      id: 'w1',
      title: 't',
      refNo: '',
      court: '',
      docType: '',
      status: 'ดำเนินการ',
      clientRole: '',
      opponent: '',
      linkedSections: [],
      notes: '',
      timeline: [],
      evidence: [],
      documents: [],
      createdAt: 1,
      updatedAt: 1
    };
    expect(caseCompleteness(ws)).toBe(0);
    expect(caseCompleteness({ ...ws, linkedSections: ['ccc-1'] })).toBe(20);
  });
});
