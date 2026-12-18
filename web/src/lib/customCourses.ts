import type { RUCourse } from '../types';
import type { CustomCourse } from './db';

/** แปลงรายวิชาเฉพาะของผู้ใช้ให้อยู่ในรูปเดียวกับรายวิชาในแคตตาล็อก เพื่อแสดง/วางแผนร่วมกัน */
export function customCourseToRuCourse(c: CustomCourse): RUCourse {
  return {
    code: c.code,
    year: c.year,
    semester: c.semester,
    credits: c.credits,
    title: c.title,
    subtitle: c.subtitle || c.category || '',
    description: c.description,
    primaryCode: c.code,
    hotSections: [],
    keywords: [],
    linkedCasesCount: 0,
    linkedSectionsCount: 0,
    category: c.category,
    prerequisite: c.prerequisite,
    isCustom: true
  };
}

export interface CustomCourseDraft {
  code: string;
  title: string;
  subtitle: string;
  description: string;
  credits: number;
  year: number;
  semester: number;
  category: string;
  prerequisite: string;
}

/**
 * ตรวจสอบข้อมูลรายวิชาที่ผู้ใช้กรอก
 * คืนรายการข้อความผิดพลาด (ว่าง = ใช้ได้) · ตรรกะล้วน ไม่พึ่ง Dexie/UI
 */
export function validateCustomCourse(
  draft: CustomCourseDraft,
  opts: { catalogCodes: string[]; existingCustomCodes: string[]; editingCode: string | null }
): string[] {
  const errors: string[] = [];
  const code = draft.code.trim().toUpperCase();

  if (!code) errors.push('กรุณากรอกรหัสวิชา');
  else if (!/^[A-Z0-9][A-Z0-9_-]*$/.test(code)) errors.push('รหัสวิชาใช้ได้เฉพาะ A-Z, 0-9, - และ _');
  else if (opts.catalogCodes.includes(code)) errors.push(`รหัส ${code} มีอยู่ในหลักสูตรหลักแล้ว`);
  else if (opts.existingCustomCodes.includes(code) && code !== opts.editingCode)
    errors.push(`รหัส ${code} มีในรายวิชาของคุณแล้ว`);

  if (!draft.title.trim()) errors.push('กรุณากรอกชื่อวิชา');
  if (!Number.isInteger(draft.credits) || draft.credits < 0 || draft.credits > 12)
    errors.push('หน่วยกิตต้องเป็นจำนวนเต็ม 0-12');
  if (!Number.isInteger(draft.year) || draft.year < 1 || draft.year > 4)
    errors.push('ชั้นปีต้องอยู่ระหว่าง 1-4');
  if (!Number.isInteger(draft.semester) || (draft.semester !== 1 && draft.semester !== 2))
    errors.push('ภาคเรียนต้องเป็น 1 หรือ 2');

  return errors;
}

/** สร้าง/อัปเดตเรคอร์ดรายวิชาเฉพาะจากแบบฟอร์ม (คืนค่า null ถ้ารหัสว่าง) */
export function draftToCustomCourse(
  draft: CustomCourseDraft,
  existing: CustomCourse | null,
  now: number
): CustomCourse | null {
  const code = draft.code.trim().toUpperCase();
  if (!code) return null;
  return {
    code,
    title: draft.title.trim(),
    subtitle: draft.subtitle.trim(),
    description: draft.description.trim(),
    credits: draft.credits,
    year: draft.year,
    semester: draft.semester,
    category: draft.category.trim(),
    prerequisite: draft.prerequisite.trim(),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now
  };
}

/**
 * จัดระเบียบแท็กบุ๊กมาร์ก: ตัดช่องว่าง/หั่นด้วยจุลภาค, ไม่ซ้ำ (ไม่สนตัวพิมพ์ใหญ่-เล็ก),
 * ยาวสุดแท็กละ 30 ตัวอักษร สูงสุด 12 แท็ก · ตรรกะล้วน ใช้ร่วมกันทุกหน้าจอ
 */
export function normalizeTags(input: string | string[]): string[] {
  const parts = Array.isArray(input) ? input : input.split(',');
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of parts) {
    const tag = raw.trim().replace(/\s+/g, ' ').slice(0, 30);
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(tag);
    if (out.length >= 12) break;
  }
  return out;
}

/** รวมแท็กทั้งหมดจากรายการบุ๊กมาร์ก (สำหรับตัวกรอง) เรียงตามจำนวนครั้งที่พบมาก่อน */
export function collectBookmarkTags(bookmarks: { tags?: string[] }[]): { tag: string; count: number }[] {
  const counts = new Map<string, { tag: string; count: number }>();
  for (const b of bookmarks) {
    for (const tag of normalizeTags(b.tags ?? [])) {
      const key = tag.toLowerCase();
      const entry = counts.get(key) ?? { tag, count: 0 };
      entry.count += 1;
      counts.set(key, entry);
    }
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'th'));
}
