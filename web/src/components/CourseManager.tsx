import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { db, type CustomCourse } from '../lib/db';
import {
  draftToCustomCourse,
  validateCustomCourse,
  type CustomCourseDraft
} from '../lib/customCourses';

interface CourseManagerProps {
  /** รหัสวิชาในแคตตาล็อกหลักสูตร (กันสร้างซ้ำกับวิชาหลัก) */
  catalogCodes: string[];
  onChanged: () => void;
}

const EMPTY_DRAFT: CustomCourseDraft = {
  code: '',
  title: '',
  subtitle: '',
  description: '',
  credits: 3,
  year: 1,
  semester: 1,
  category: '',
  prerequisite: ''
};

/**
 * จัดการรายวิชาเฉพาะของผู้ใช้ (PRD §4.2) · เก็บใน IndexedDB เท่านั้น
 * รายวิชาที่สร้างจะถูกผสานเข้าแผนที่หลักสูตรและตัวเลือกในแผนการเรียนทันที
 */
export function CourseManager({ catalogCodes, onChanged }: CourseManagerProps) {
  const [courses, setCourses] = useState<CustomCourse[]>([]);
  const [draft, setDraft] = useState<CustomCourseDraft>(EMPTY_DRAFT);
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  async function reload() {
    const list = await db.customCourses.orderBy('code').toArray();
    setCourses(list);
  }

  useEffect(() => {
    void reload();
  }, []);

  function startEdit(c: CustomCourse) {
    setEditingCode(c.code);
    setDraft({
      code: c.code,
      title: c.title,
      subtitle: c.subtitle,
      description: c.description,
      credits: c.credits,
      year: c.year,
      semester: c.semester,
      category: c.category,
      prerequisite: c.prerequisite
    });
    setErrors([]);
    setNotice(null);
  }

  function resetForm() {
    setDraft(EMPTY_DRAFT);
    setEditingCode(null);
    setErrors([]);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const errs = validateCustomCourse(draft, {
      catalogCodes,
      existingCustomCodes: courses.map((c) => c.code),
      editingCode
    });
    setErrors(errs);
    if (errs.length > 0) return;

    const existing = editingCode
      ? ((await db.customCourses.get(editingCode)) ?? null)
      : null;
    const record = draftToCustomCourse(draft, existing, Date.now());
    if (!record) return;

    if (editingCode && editingCode !== record.code) {
      await db.customCourses.delete(editingCode);
    }
    await db.customCourses.put(record);
    await reload();
    onChanged();
    setNotice(
      editingCode
        ? `แก้ไขวิชา ${record.code} แล้ว`
        : `เพิ่มวิชา ${record.code} (${record.title}) เข้าหลักสูตรของฉันแล้ว`
    );
    resetForm();
  }

  async function remove(code: string) {
    if (!window.confirm(`ลบวิชาเฉพาะ ${code} ออกจากเครื่อง?`)) return;
    await db.customCourses.delete(code);
    await reload();
    onChanged();
    if (editingCode === code) resetForm();
    setNotice(`ลบวิชา ${code} แล้ว`);
  }

  const inputCls =
    'mt-1 block min-h-[36px] w-full rounded-lg border border-hairline bg-paper px-2.5 py-1.5 text-xs text-ink';

  return (
    <section className="rounded-xl border border-hairline bg-surface p-4 space-y-4">
      <div>
        <h2 className="text-sm font-bold text-ink">รายวิชาของฉัน (เพิ่มเองในเครื่อง)</h2>
        <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">
          เพิ่มวิชาที่แคตตาล็อกหลักไม่มี หรือวิชาจากหลักสูตรอื่น · จะปรากฏในแผนที่หลักสูตร
          และใช้ในแผนการเรียน/ติดตามหน่วยกิตได้ทันที โดยไม่ต้องใช้เซิร์ฟเวอร์
        </p>
      </div>

      <form onSubmit={(e) => void save(e)} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs text-ink-secondary">
            รหัสวิชา *
            <input
              value={draft.code}
              onChange={(e) => setDraft({ ...draft, code: e.target.value })}
              placeholder="เช่น LAW2106 หรือวิชาจากสถาบันอื่น"
              className={inputCls}
            />
          </label>
          <label className="text-xs text-ink-secondary">
            ชื่อวิชา *
            <input
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              placeholder="ชื่อรายวิชา"
              className={inputCls}
            />
          </label>
          <label className="text-xs text-ink-secondary">
            หน่วยกิต (0-12)
            <input
              type="number"
              min={0}
              max={12}
              value={draft.credits}
              onChange={(e) => setDraft({ ...draft, credits: Number(e.target.value) })}
              className={inputCls}
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs text-ink-secondary">
              ชั้นปี (1-4)
              <select value={draft.year} onChange={(e) => setDraft({ ...draft, year: Number(e.target.value) })} className={inputCls}>
                {[1, 2, 3, 4].map((y) => (
                  <option key={y} value={y}>ปี {y}</option>
                ))}
              </select>
            </label>
            <label className="text-xs text-ink-secondary">
              ภาคเรียน
              <select value={draft.semester} onChange={(e) => setDraft({ ...draft, semester: Number(e.target.value) })} className={inputCls}>
                {[1, 2].map((s) => (
                  <option key={s} value={s}>ภาค {s}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="text-xs text-ink-secondary">
            หมวดวิชา
            <input
              value={draft.category}
              onChange={(e) => setDraft({ ...draft, category: e.target.value })}
              placeholder="เช่น วิชาเลือกเฉพาะ / กฎหมายระหว่างประเทศ"
              className={inputCls}
            />
          </label>
          <label className="text-xs text-ink-secondary">
            วิชาบังคับก่อน
            <input
              value={draft.prerequisite}
              onChange={(e) => setDraft({ ...draft, prerequisite: e.target.value })}
              placeholder="เช่น LAW2104 (ถ้ามี)"
              className={inputCls}
            />
          </label>
          <label className="text-xs text-ink-secondary sm:col-span-2">
            คำอธิบายรายวิชา
            <input
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              placeholder="ขอบเขตเนื้อหาโดยย่อ (ไม่บังคับ)"
              className={inputCls}
            />
          </label>
        </div>

        {errors.length > 0 && (
          <ul className="space-y-1 rounded-lg border border-accent/30 bg-accent-subtle px-3 py-2 text-xs text-accent">
            {errors.map((err) => (
              <li key={err}>• {err}</li>
            ))}
          </ul>
        )}
        {notice && <p className="text-xs font-semibold text-success">{notice}</p>}

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-on-accent"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            {editingCode ? 'บันทึกการแก้ไข' : 'เพิ่มรายวิชา'}
          </button>
          {editingCode && (
            <button
              type="button"
              onClick={resetForm}
              className="min-h-[38px] rounded-lg border border-hairline bg-paper px-3.5 py-2 text-xs font-semibold text-ink-secondary hover:border-accent"
            >
              ยกเลิกการแก้ไข
            </button>
          )}
        </div>
      </form>

      {courses.length > 0 ? (
        <ul className="divide-y divide-hairline rounded-lg border border-hairline bg-paper">
          {courses.map((c) => (
            <li key={c.code} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <div className="min-w-0">
                <span className="text-xs font-bold text-accent">{c.code}</span>{' '}
                <span className="tabular-nums text-[11px] text-ink-muted">
                  ปี {c.year} ภาค {c.semester} · {c.credits} นก.
                  {c.category ? ` · ${c.category}` : ''}
                  {c.prerequisite ? ` · ต้องเรียน ${c.prerequisite} ก่อน` : ''}
                </span>
                <p className="truncate text-xs font-semibold text-ink">{c.title}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => startEdit(c)}
                  aria-label={`แก้ไข ${c.code}`}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-hairline px-2.5 py-1 text-xs font-medium text-ink-secondary hover:border-accent hover:text-accent"
                >
                  <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} />
                  แก้ไข
                </button>
                <button
                  type="button"
                  onClick={() => void remove(c.code)}
                  aria-label={`ลบ ${c.code}`}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-hairline px-2.5 py-1 text-xs font-medium text-ink-secondary hover:border-accent hover:text-accent"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                  ลบ
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-ink-muted">
          ยังไม่มีรายวิชาเฉพาะ · ใช้ฟอร์มด้านบนเพื่อเพิ่มวิชาของคุณเอง
        </p>
      )}
    </section>
  );
}
