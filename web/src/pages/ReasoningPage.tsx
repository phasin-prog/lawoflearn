import { useEffect, useMemo, useState } from 'react';
import { Plus, Scale, Trash2 } from 'lucide-react';
import type { CaseEntry, DekaEntry } from '../types';
import { db, type ReasoningDraft, type ReasoningIssue } from '../lib/db';
import { loadCasesIndex, loadDekasIndex } from '../lib/dataLoader';
import { formatSectionRef } from '../lib/lawLabels';

interface ReasoningPageProps {
  onOpenSection: (sectionId: string) => void;
}

function newIssue(title = ''): ReasoningIssue {
  return {
    id: `issue-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    rule: '',
    application: '',
    conclusion: ''
  };
}

/**
 * Legal Reasoning (PRD §4.6 + Phase 2): ฝึกวินิจฉัยหลายประเด็นในโจทย์เดียว
 * โครงสร้างต่อประเด็น: Issue → Rule → Application → Conclusion
 * เลือกแหล่งโจทย์จากคลังคดีหรือฎีกาที่มีอยู่แล้วในเครื่อง, ร่างทั้งหมดเก็บใน IndexedDB
 */
export function ReasoningPage({ onOpenSection }: ReasoningPageProps) {
  const [sourceType, setSourceType] = useState<'case' | 'deka'>('case');
  const [cases, setCases] = useState<CaseEntry[]>([]);
  const [dekas, setDekas] = useState<DekaEntry[]>([]);
  const [sourceId, setSourceId] = useState('');
  const [draft, setDraft] = useState<ReasoningDraft | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([loadCasesIndex(), loadDekasIndex()])
      .then(([caseList, dekaList]) => {
        setCases(caseList);
        setDekas(dekaList);
        setSourceId(caseList[0]?.id || '');
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const sourceOptions = useMemo(
    () =>
      sourceType === 'case'
        ? cases.map((c) => ({ id: c.id, label: c.title, sections: c.sections }))
        : dekas.map((d) => ({ id: d.id, label: `${d.dekaNoThai} · ${d.title}`, sections: d.sections })),
    [sourceType, cases, dekas]
  );

  const currentSource = sourceOptions.find((s) => s.id === sourceId);
  const tid = sourceId ? `${sourceType}:${sourceId}` : '';

  useEffect(() => {
    if (!sourceId) {
      setDraft(null);
      return;
    }
    let active = true;
    db.reasoningDrafts.get(tid).then((existing) => {
      if (!active) return;
      setDraft(
        existing ?? {
          id: tid,
          sourceType,
          sourceId,
          title: currentSource?.label ?? '',
          issues: [newIssue('ประเด็นที่ 1')],
          updatedAt: Date.now()
        }
      );
      setSavedAt(existing?.updatedAt ?? null);
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tid]);

  function switchSourceType(next: 'case' | 'deka') {
    setSourceType(next);
    const first = next === 'case' ? cases[0]?.id : dekas[0]?.id;
    setSourceId(first || '');
  }

  function patchIssue(issueId: string, patch: Partial<ReasoningIssue>) {
    setDraft((prev) =>
      prev
        ? { ...prev, issues: prev.issues.map((i) => (i.id === issueId ? { ...i, ...patch } : i)) }
        : prev
    );
  }

  async function saveDraft() {
    if (!draft) return;
    const toSave: ReasoningDraft = { ...draft, updatedAt: Date.now() };
    await db.reasoningDrafts.put(toSave);
    setDraft(toSave);
    setSavedAt(toSave.updatedAt);
  }

  const filledCount = (draft?.issues ?? []).filter(
    (i) => i.rule.trim() && i.application.trim() && i.conclusion.trim()
  ).length;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
          <Scale className="h-5 w-5 text-accent" strokeWidth={1.75} />
          ฝึกวินิจฉัยกฎหมาย (Legal Reasoning)
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
          แยกประเด็นข้อกฎหมายทีละประเด็น แล้วเขียน วางหลัก (Rule) → ปรับบท (Application) →
          สรุปผล (Conclusion) ร่างถูกเก็บในเครื่องอัตโนมัติเมื่อกดบันทึก
        </p>
      </div>

      <div className="rounded-xl border border-hairline bg-surface p-4 space-y-3">
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-xs text-ink-secondary">
            แหล่งโจทย์
            <select
              value={sourceType}
              onChange={(e) => switchSourceType(e.target.value as 'case' | 'deka')}
              className="mt-1 block min-h-[36px] rounded-lg border border-hairline bg-paper px-2.5 py-1.5 text-xs text-ink"
            >
              <option value="case">คลังคดีจริง</option>
              <option value="deka">คำพิพากษาศาลฎีกา</option>
            </select>
          </label>
          <label className="min-w-0 flex-1 text-xs text-ink-secondary">
            {loading ? 'กำลังโหลด…' : sourceType === 'case' ? 'เลือกคดี' : 'เลือกฎีกา'}
            <select
              value={sourceId}
              onChange={(e) => setSourceId(e.target.value)}
              className="mt-1 block min-h-[36px] w-full rounded-lg border border-hairline bg-paper px-2.5 py-1.5 text-xs text-ink"
            >
              {sourceOptions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {currentSource && (
          <div>
            <p className="text-xs font-semibold text-ink-secondary">มาตราที่เกี่ยวโยงกับแหล่งโจทย์นี้</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {currentSource.sections.map((sid) => (
                <button
                  key={sid}
                  type="button"
                  onClick={() => onOpenSection(sid)}
                  className="min-h-[32px] rounded-md border border-hairline bg-paper px-2.5 py-1 text-xs font-medium text-ink-secondary hover:border-accent hover:text-accent"
                >
                  {formatSectionRef(sid)}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {draft && (
        <div className="space-y-3">
          {draft.issues.map((issue, idx) => (
            <section
              key={issue.id}
              aria-label={`ประเด็นที่ ${idx + 1}`}
              className="rounded-xl border border-hairline bg-surface p-4 space-y-3"
            >
              <div className="flex items-center gap-2">
                <input
                  value={issue.title}
                  onChange={(e) => patchIssue(issue.id, { title: e.target.value })}
                  placeholder={`ประเด็นที่ ${idx + 1} (จับประเด็นข้อพิพาท)`}
                  className="min-h-[36px] min-w-0 flex-1 rounded-lg border border-hairline bg-paper px-3 py-1.5 text-sm font-semibold text-ink"
                />
                <button
                  type="button"
                  aria-label={`ลบประเด็นที่ ${idx + 1}`}
                  disabled={draft.issues.length <= 1}
                  onClick={() =>
                    setDraft((prev) =>
                      prev ? { ...prev, issues: prev.issues.filter((i) => i.id !== issue.id) } : prev
                    )
                  }
                  className="min-h-[36px] shrink-0 rounded-md border border-hairline px-2.5 py-1.5 text-xs text-ink-secondary hover:border-accent hover:text-accent disabled:opacity-40"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>

              {(
                [
                  ['rule', '2. วางหลักกฎหมาย (Rule)', 'ตัวบท องค์ประกอบ และข้อยกเว้นที่เกี่ยวข้อง…'],
                  ['application', '3. ปรับบทกฎหมาย (Application)', 'นำข้อเท็จจริงเทียบกับองค์ประกอบทีละประเด็น…'],
                  ['conclusion', '4. สรุปผล (Conclusion)', 'คำตอบต่อข้อพิพาทสั้น ชัด พร้อมเหตุผล…']
                ] as const
              ).map(([field, label, placeholder]) => (
                <label key={field} className="block text-xs font-semibold text-ink-secondary">
                  {label}
                  <textarea
                    value={issue[field]}
                    onChange={(e) => patchIssue(issue.id, { [field]: e.target.value })}
                    placeholder={placeholder}
                    rows={4}
                    className="font-law mt-1 block w-full rounded-lg border border-hairline bg-paper px-3 py-2 text-sm leading-relaxed text-ink"
                  />
                </label>
              ))}
            </section>
          ))}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setDraft((prev) =>
                  prev
                    ? { ...prev, issues: [...prev.issues, newIssue(`ประเด็นที่ ${prev.issues.length + 1}`)] }
                    : prev
                )
              }
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-hairline bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:border-accent"
            >
              <Plus className="h-4 w-4" strokeWidth={1.75} />
              เพิ่มประเด็น
            </button>
            <button
              type="button"
              onClick={() => void saveDraft()}
              className="min-h-[40px] rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-on-accent"
            >
              บันทึกร่างวินิจฉัย
            </button>
            <span className="tabular-nums text-xs text-ink-muted">
              เขียนครบวางหลัก ปรับบท สรุป แล้ว {filledCount}/{draft.issues.length} ประเด็น
              {savedAt ? ` · บันทึกล่าสุด ${new Date(savedAt).toLocaleString('th-TH')}` : ''}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
