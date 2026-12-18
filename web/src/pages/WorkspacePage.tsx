import { useEffect, useMemo, useState } from 'react';
import { Download, FileText, FolderKanban, Paperclip, Plus, Trash2, X } from 'lucide-react';
import type { WritingKit } from '../types';
import {
  db,
  type DraftDocument,
  type EvidenceItem,
  type FileAttachment,
  type TimelineEvent,
  type WorkspaceCase
} from '../lib/db';
import { loadWritingKit } from '../lib/dataLoader';
import {
  formatDate,
  formatDateTime,
  daysUntil,
  caseCompleteness,
  sortedTimeline,
  validateAttachmentMeta,
  fileToAttachment,
  attachmentDataUrl,
  formatFileSize,
  MAX_ATTACHMENT_BYTES
} from '../lib/workspace';
import { formatSectionRef, parseThaiSectionRef } from '../lib/lawLabels';
import { handleTabListKeyDown } from '../lib/a11y';

interface WorkspacePageProps {
  onOpenSection: (sectionId: string) => void;
}

const STATUSES = ['รับเรื่อง', 'อยู่ระหว่างดำเนินการ', 'รอพิจารณา', 'เสร็จสิ้น'];
const TIMELINE_KINDS = ['กำหนดส่ง', 'นัดพิจารณา', 'ยื่นเอกสาร', 'เหตุการณ์สำคัญ', 'อื่นๆ'];

function emptyCase(title: string): WorkspaceCase {
  const now = Date.now();
  return {
    id: `case-${now}-${Math.random().toString(36).slice(2, 8)}`,
    title,
    refNo: '',
    court: '',
    docType: 'คดีแพ่ง',
    status: STATUSES[0],
    clientRole: '',
    opponent: '',
    linkedSections: [],
    notes: '',
    timeline: [],
    evidence: [],
    documents: [],
    createdAt: now,
    updatedAt: now
  };
}

function toDateInput(ts?: number): string {
  if (!ts) return '';
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Practical Legal Workspace (PRD Phase 3) · พื้นที่ทำงานคดีส่วนตัวในเครื่องทั้งหมด (ไม่ใช้ API):
 * จัดการแฟ้มคดี, เส้นเวลาคดี, จัดระเบียบหลักฐาน, ร่างเอกสารจากแบบร่างใน WritingKit,
 * มาตราอ้างอิงเชื่อมกับฐานความรู้ ข้อมูลผู้ใช้บันทึกเอง ไม่ถูกส่งออกไปนอกเครื่อง
 */
export function WorkspacePage({ onOpenSection }: WorkspacePageProps) {
  const [cases, setCases] = useState<WorkspaceCase[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [kit, setKit] = useState<WritingKit | null>(null);
  const [sectionInput, setSectionInput] = useState('');
  const [eventForm, setEventForm] = useState({ date: '', kind: TIMELINE_KINDS[0], title: '', detail: '' });
  const [evidenceForm, setEvidenceForm] = useState({ name: '', kind: 'เอกสาร', detail: '', date: '' });
  const [templateId, setTemplateId] = useState('');
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [pendingEvidenceFile, setPendingEvidenceFile] = useState<FileAttachment | null>(null);
  const [attachMsg, setAttachMsg] = useState<string | null>(null);

  useEffect(() => {
    db.workspaceCases.orderBy('updatedAt').reverse().toArray().then(setCases).catch(console.error);
    loadWritingKit().then(setKit).catch(console.error);
  }, []);

  const selected = useMemo(
    () => cases.find((c) => c.id === selectedId) ?? null,
    [cases, selectedId]
  );

  async function persist(next: WorkspaceCase) {
    const saved = { ...next, updatedAt: Date.now() };
    await db.workspaceCases.put(saved);
    setCases((prev) => {
      const rest = prev.filter((c) => c.id !== saved.id);
      return [saved, ...rest].sort((a, b) => b.updatedAt - a.updatedAt);
    });
    setSavedMsg(`บันทึก “${saved.title}” แล้ว (${formatDateTime(saved.updatedAt)})`);
  }

  function patch(patchObj: Partial<WorkspaceCase>) {
    if (!selected) return;
    void persist({ ...selected, ...patchObj });
  }

  async function createCase() {
    const title = newTitle.trim();
    if (!title) return;
    const created = emptyCase(title);
    await db.workspaceCases.put(created);
    setCases((prev) => [created, ...prev]);
    setSelectedId(created.id);
    setNewTitle('');
  }

  async function removeCase(id: string) {
    if (!window.confirm('ลบแฟ้มคดีนี้ออกจากเครื่อง? การกระทำนี้ย้อนไม่ได้')) return;
    await db.workspaceCases.delete(id);
    setCases((prev) => prev.filter((c) => c.id !== id));
    if (selectedId === id) setSelectedId(null);
  }

  function addSectionLink() {
    if (!selected) return;
    const sid = parseThaiSectionRef(sectionInput);
    if (!sid) {
      setSavedMsg('รูปแบบไม่ถูกต้อง ใช้เช่น ป.พ.พ. 1382 หรือ ป.อ. ม.287');
      return;
    }
    if (selected.linkedSections.includes(sid)) return;
    patch({ linkedSections: [...selected.linkedSections, sid] });
    setSectionInput('');
  }

  function addEvent() {
    if (!selected || !eventForm.title.trim() || !eventForm.date) return;
    const ev: TimelineEvent = {
      id: `ev-${Date.now()}`,
      date: new Date(`${eventForm.date}T00:00:00`).getTime(),
      kind: eventForm.kind,
      title: eventForm.title.trim(),
      detail: eventForm.detail.trim()
    };
    patch({ timeline: [...selected.timeline, ev] });
    setEventForm({ date: '', kind: TIMELINE_KINDS[0], title: '', detail: '' });
  }

  /** อ่านไฟล์ที่ผู้ใช้เลือกในเครื่องและเก็บเป็น base64 ใน IndexedDB เท่านั้น (ไม่มีการอัปโหลดใดๆ) */
  async function readAttachment(file: File): Promise<FileAttachment | null> {
    const err = validateAttachmentMeta({ name: file.name, type: file.type, size: file.size });
    if (err) {
      setAttachMsg(err);
      return null;
    }
    setAttachMsg(null);
    return fileToAttachment(file);
  }

  async function onEvidenceFileChosen(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const attachment = await readAttachment(file);
    if (attachment) setPendingEvidenceFile(attachment);
  }

  async function onDocumentFileChosen(docId: string, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selected) return;
    const attachment = await readAttachment(file);
    if (!attachment) return;
    patch({
      documents: selected.documents.map((d) =>
        d.id === docId ? { ...d, attachment, updatedAt: Date.now() } : d
      )
    });
  }

  function addEvidence() {
    if (!selected || !evidenceForm.name.trim()) return;
    const item: EvidenceItem = {
      id: `evd-${Date.now()}`,
      name: evidenceForm.name.trim(),
      kind: evidenceForm.kind,
      detail: evidenceForm.detail.trim(),
      date: evidenceForm.date ? new Date(`${evidenceForm.date}T00:00:00`).getTime() : undefined,
      attachment: pendingEvidenceFile ?? undefined
    };
    patch({ evidence: [...selected.evidence, item] });
    setEvidenceForm({ name: '', kind: 'เอกสาร', detail: '', date: '' });
    setPendingEvidenceFile(null);
  }

  async function addDocument() {
    if (!selected) return;
    const template = kit?.pleadingTemplates?.find((t) => t.id === templateId);
    const doc: DraftDocument = {
      id: `doc-${Date.now()}`,
      title: template ? template.title : 'ร่างเอกสารใหม่',
      content: template ? template.parts.join('\n\n') : '',
      updatedAt: Date.now()
    };
    await persist({ ...selected, documents: [...selected.documents, doc] });
  }

  const templates = kit?.pleadingTemplates ?? [];
  const now = Date.now();

  const inputCls =
    'mt-1 block min-h-[36px] w-full rounded-lg border border-hairline bg-paper px-2.5 py-1.5 text-xs text-ink';

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
          <FolderKanban className="h-5 w-5 text-accent" strokeWidth={1.75} />
          พื้นที่ทำงานคดี
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
          จัดการแฟ้มคดี เส้นเวลา หลักฐาน และร่างเอกสารของคุณ · ทุกอย่างเก็บในเครื่องนี้เท่านั้น
          ไม่มีการส่งข้อมูลออกไปภายนอก
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-2 rounded-xl border border-hairline bg-surface p-4">
        <label className="min-w-0 flex-1 text-xs text-ink-secondary">
          ชื่อแฟ้มคดีใหม่
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void createCase()}
            placeholder="เช่น คดีผิดสัญญาซื้อขาย · ร้าน ก. กับ บริษัท ข."
            className={inputCls}
          />
        </label>
        <button
          type="button"
          onClick={() => void createCase()}
          disabled={!newTitle.trim()}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold text-on-accent disabled:opacity-50"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          สร้างแฟ้มคดี
        </button>
      </div>

      {savedMsg && <p className="text-xs font-medium text-accent">{savedMsg}</p>}
      {attachMsg && <p className="text-xs font-medium text-accent">{attachMsg}</p>}

      {cases.length === 0 ? (
        <p className="rounded-xl border border-dashed border-hairline bg-subtle/50 p-4 text-xs leading-relaxed text-ink-muted">
          ยังไม่มีแฟ้มคดี · สร้างแฟ้มแรกด้านบน แล้วเติมเส้นเวลา หลักฐาน และร่างเอกสารได้ทันที
          (ข้อมูลทั้งหมดอยู่ในเบราว์เซอร์เครื่องนี้)
        </p>
      ) : (
        <div
          className="flex flex-wrap gap-1.5"
          role="tablist"
          aria-label="แฟ้มคดีของคุณ"
          onKeyDown={(e) =>
            handleTabListKeyDown(
              e,
              cases.map((c) => c.id),
              selectedId || '',
              setSelectedId
            )
          }
        >
          {cases.map((c) => {
            const active = c.id === selectedId;
            const remaining = c.deadlineAt ? daysUntil(c.deadlineAt, now) : null;
            return (
              <button
                key={c.id}
                role="tab"
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                type="button"
                onClick={() => setSelectedId(c.id)}
                className={`min-h-[36px] rounded-lg border px-3 py-2 text-left text-xs transition ${
                  active
                    ? 'border-accent bg-accent-subtle font-semibold text-accent'
                    : 'border-hairline bg-surface font-medium text-ink-secondary hover:border-accent/50'
                }`}
              >
                {c.title}
                {remaining !== null && (
                  <span className="tabular-nums ml-1.5 font-normal">
                    · {remaining < 0 ? `เลยกำหนด ${-remaining} วัน` : `อีก ${remaining} วัน`}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {selected && (
        <div className="space-y-4">
          {/* ข้อมูลคดี */}
          <section className="rounded-xl border border-hairline bg-surface p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-sm font-bold text-ink">ข้อมูลแฟ้มคดี</h2>
              <span className="tabular-nums text-[11px] text-ink-muted">
                ครบถ้วน {caseCompleteness(selected)}% · อัปเดต {formatDateTime(selected.updatedAt)}
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs text-ink-secondary">
                ชื่อคดี
                <input value={selected.title} onChange={(e) => patch({ title: e.target.value })} className={inputCls} />
              </label>
              <label className="text-xs text-ink-secondary">
                สถานะ
                <select value={selected.status} onChange={(e) => patch({ status: e.target.value })} className={inputCls}>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label className="text-xs text-ink-secondary">
                เลขคดี/เลขที่อ้างอิง
                <input value={selected.refNo} onChange={(e) => patch({ refNo: e.target.value })} placeholder="เช่น ผบ.123/2569" className={inputCls} />
              </label>
              <label className="text-xs text-ink-secondary">
                ศาล
                <input value={selected.court} onChange={(e) => patch({ court: e.target.value })} className={inputCls} />
              </label>
              <label className="text-xs text-ink-secondary">
                ประเภทคดี
                <input value={selected.docType} onChange={(e) => patch({ docType: e.target.value })} className={inputCls} />
              </label>
              <label className="text-xs text-ink-secondary">
                กำหนดเวลาสำคัญ (ยื่น/นัด)
                <input
                  type="date"
                  value={toDateInput(selected.deadlineAt)}
                  onChange={(e) =>
                    patch({ deadlineAt: e.target.value ? new Date(`${e.target.value}T00:00:00`).getTime() : undefined })
                  }
                  className={inputCls}
                />
              </label>
              <label className="text-xs text-ink-secondary">
                ฝ่ายของเรา (โจทก์/จำเลย/ผู้ร้อง…)
                <input value={selected.clientRole} onChange={(e) => patch({ clientRole: e.target.value })} className={inputCls} />
              </label>
              <label className="text-xs text-ink-secondary">
                คู่ความอีกฝ่าย
                <input value={selected.opponent} onChange={(e) => patch({ opponent: e.target.value })} className={inputCls} />
              </label>
            </div>
            <label className="block text-xs text-ink-secondary">
              หมายเหตุคดี
              <textarea
                value={selected.notes}
                onChange={(e) => patch({ notes: e.target.value })}
                rows={3}
                className="mt-1 block w-full rounded-lg border border-hairline bg-paper px-3 py-2 text-sm text-ink"
              />
            </label>

            <div>
              <p className="text-xs font-semibold text-ink-secondary">มาตราอ้างอิง</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {selected.linkedSections.map((sid) => (
                  <span
                    key={sid}
                    className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-hairline bg-paper px-2 py-1 text-xs"
                  >
                    <button type="button" className="inline-flex min-h-[32px] items-center font-medium text-ink-secondary hover:text-accent" onClick={() => onOpenSection(sid)}>
                      {formatSectionRef(sid)}
                    </button>
                    <button
                      type="button"
                      aria-label={`ลบ ${sid}`}
                      onClick={() => patch({ linkedSections: selected.linkedSections.filter((s) => s !== sid) })}
                      className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-md text-ink-muted hover:text-accent"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </button>
                  </span>
                ))}
              </div>
              <div className="mt-2 flex gap-2">
                <input
                  value={sectionInput}
                  onChange={(e) => setSectionInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addSectionLink()}
                  placeholder="มาตรา เช่น ป.พ.พ. 1382"
                  className="min-h-[34px] flex-1 rounded-lg border border-hairline bg-paper px-2.5 py-1.5 text-xs text-ink"
                />
                <button type="button" onClick={addSectionLink} className="min-h-[34px] rounded-lg border border-hairline bg-paper px-3 py-1.5 text-xs font-semibold text-ink-secondary hover:border-accent">
                  + มาตรา
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void removeCase(selected.id)}
              className="min-h-[34px] rounded-lg border border-accent/40 px-3 py-1.5 text-xs font-semibold text-accent hover:bg-accent-subtle"
            >
              ลบแฟ้มคดีนี้
            </button>
          </section>

          {/* เส้นเวลา */}
          <section className="rounded-xl border border-hairline bg-surface p-4 space-y-3">
            <h2 className="text-sm font-bold text-ink">เส้นเวลาคดี</h2>
            <div className="grid gap-2 sm:grid-cols-4">
              <label className="text-xs text-ink-secondary">
                วันที่
                <input type="date" value={eventForm.date} onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })} className={inputCls} />
              </label>
              <label className="text-xs text-ink-secondary">
                ประเภท
                <select value={eventForm.kind} onChange={(e) => setEventForm({ ...eventForm, kind: e.target.value })} className={inputCls}>
                  {TIMELINE_KINDS.map((k) => (
                    <option key={k} value={k}>{k}</option>
                  ))}
                </select>
              </label>
              <label className="text-xs text-ink-secondary sm:col-span-2">
                เหตุการณ์
                <input value={eventForm.title} onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })} placeholder="เช่น ยื่นคำฟ้อง, นัดสืบพยาน" className={inputCls} />
              </label>
            </div>
            <div className="flex gap-2">
              <input
                value={eventForm.detail}
                onChange={(e) => setEventForm({ ...eventForm, detail: e.target.value })}
                placeholder="รายละเอียดเพิ่มเติม (ไม่บังคับ)"
                className="min-h-[34px] flex-1 rounded-lg border border-hairline bg-paper px-2.5 py-1.5 text-xs text-ink"
              />
              <button type="button" onClick={addEvent} disabled={!eventForm.date || !eventForm.title.trim()} className="min-h-[34px] shrink-0 rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-paper disabled:opacity-50">
                + เหตุการณ์
              </button>
            </div>
            {selected.timeline.length > 0 ? (
              <ol className="space-y-2">
                {sortedTimeline(selected.timeline).map((ev) => (
                  <li key={ev.id} className="flex items-start justify-between gap-2 rounded-lg border border-hairline bg-paper px-3 py-2">
                    <div>
                      <p className="tabular-nums text-[11px] text-ink-muted">
                        {formatDate(ev.date)} · {ev.kind}
                      </p>
                      <p className="text-sm font-medium text-ink">{ev.title}</p>
                      {ev.detail && <p className="text-xs text-ink-secondary">{ev.detail}</p>}
                    </div>
                    <button
                      type="button"
                      aria-label={`ลบเหตุการณ์ ${ev.title}`}
                      onClick={() => patch({ timeline: selected.timeline.filter((t) => t.id !== ev.id) })}
                      className="inline-flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded-md text-ink-muted hover:text-accent"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-xs text-ink-muted">ยังไม่มีเหตุการณ์ในเส้นเวลา</p>
            )}
          </section>

          {/* หลักฐาน */}
          <section className="rounded-xl border border-hairline bg-surface p-4 space-y-3">
            <h2 className="text-sm font-bold text-ink">หลักฐาน</h2>
            <div className="grid gap-2 sm:grid-cols-4">
              <label className="text-xs text-ink-secondary">
                ชื่อหลักฐาน
                <input value={evidenceForm.name} onChange={(e) => setEvidenceForm({ ...evidenceForm, name: e.target.value })} placeholder="เช่น สัญญาซื้อขาย ฉบับลงวันที่…" className={inputCls} />
              </label>
              <label className="text-xs text-ink-secondary">
                ประเภท
                <select value={evidenceForm.kind} onChange={(e) => setEvidenceForm({ ...evidenceForm, kind: e.target.value })} className={inputCls}>
                  {['เอกสาร', 'พยานบุคคล', 'พยานผู้เชี่ยวชาญ', 'วัตถุพยาน', 'อิเล็กทรอนิกส์'].map((k) => (
                    <option key={k} value={k}>{k}</option>
                  ))}
                </select>
              </label>
              <label className="text-xs text-ink-secondary">
                วันที่ได้มา/เอกสาร
                <input type="date" value={evidenceForm.date} onChange={(e) => setEvidenceForm({ ...evidenceForm, date: e.target.value })} className={inputCls} />
              </label>
              <label className="text-xs text-ink-secondary">
                หมายเหตุ
                <input value={evidenceForm.detail} onChange={(e) => setEvidenceForm({ ...evidenceForm, detail: e.target.value })} className={inputCls} />
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label
                htmlFor="evidence-file-input"
                className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-hairline bg-paper px-3 py-1.5 text-xs font-semibold text-ink-secondary hover:border-accent hover:text-accent"
              >
                <Paperclip className="h-3.5 w-3.5" strokeWidth={1.75} />
                แนบไฟล์หลักฐาน (เก็บในเครื่อง สูงสุด {formatFileSize(MAX_ATTACHMENT_BYTES)})
              </label>
              <input
                id="evidence-file-input"
                type="file"
                className="sr-only"
                onChange={(e) => void onEvidenceFileChosen(e)}
              />
              {pendingEvidenceFile && (
                <span className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-hairline bg-paper px-2 py-1 text-[11px] font-medium text-ink-secondary">
                  <Paperclip className="h-3 w-3" strokeWidth={1.5} />
                  {pendingEvidenceFile.fileName} ({formatFileSize(pendingEvidenceFile.size)})
                  <button
                    type="button"
                    aria-label="เอาไฟล์แนบออก"
                    onClick={() => setPendingEvidenceFile(null)}
                    className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-md text-ink-muted hover:text-accent"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </span>
              )}
            </div>
            <button type="button" onClick={addEvidence} disabled={!evidenceForm.name.trim()} className="min-h-[34px] rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-paper disabled:opacity-50">
              + เพิ่มหลักฐาน
            </button>
            {selected.evidence.length > 0 ? (
              <ul className="space-y-2">
                {selected.evidence.map((ev) => (
                  <li key={ev.id} className="flex items-start justify-between gap-2 rounded-lg border border-hairline bg-paper px-3 py-2">
                    <div>
                      <p className="text-sm font-medium text-ink">{ev.name}</p>
                      <p className="text-[11px] text-ink-muted">
                        {ev.kind}
                        {ev.date ? ` · ${formatDate(ev.date)}` : ''}
                        {ev.detail ? ` · ${ev.detail}` : ''}
                      </p>
                      {ev.attachment && (
                        <p className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-ink-secondary">
                          <span className="inline-flex items-center gap-1">
                            <Paperclip className="h-3 w-3" strokeWidth={1.5} />
                            {ev.attachment.fileName} ({formatFileSize(ev.attachment.size)})
                          </span>
                          <a
                            href={attachmentDataUrl(ev.attachment)}
                            download={ev.attachment.fileName}
                            className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                          >
                            <Download className="h-3 w-3" strokeWidth={1.75} />
                            โหลดไฟล์
                          </a>
                          <button
                            type="button"
                            onClick={() =>
                              patch({
                                evidence: selected.evidence.map((x) => {
                                  if (x.id !== ev.id) return x;
                                  const { attachment: _drop, ...rest } = x;
                                  void _drop;
                                  return rest;
                                })
                              })
                            }
                            className="inline-flex min-h-[32px] items-center font-medium text-ink-muted hover:text-accent"
                          >
                            เอาไฟล์ออก
                          </button>
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label={`ลบหลักฐาน ${ev.name}`}
                      onClick={() => patch({ evidence: selected.evidence.filter((x) => x.id !== ev.id) })}
                      className="inline-flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded-md text-ink-muted hover:text-accent"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-ink-muted">ยังไม่มีรายการหลักฐาน · เพิ่มชื่อรายการและแนบไฟล์ได้จากฟอร์มด้านบน ไฟล์ถูกเก็บในเบราว์เซอร์เครื่องนี้เท่านั้น</p>
            )}
          </section>

          {/* ร่างเอกสาร */}
          <section className="rounded-xl border border-hairline bg-surface p-4 space-y-3">
            <div className="flex flex-wrap items-end gap-2">
              <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
                <FileText className="h-4 w-4 text-accent" strokeWidth={1.75} />
                ร่างเอกสาร
              </h2>
              <select
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
                className="min-h-[34px] rounded-lg border border-hairline bg-paper px-2.5 py-1.5 text-xs text-ink"
                aria-label="เลือกแบบร่าง"
              >
                <option value="">ร่างเปล่า</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
              <button type="button" onClick={() => void addDocument()} className="min-h-[34px] rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-on-accent">
                + ร่างเอกสารใหม่
              </button>
            </div>

            {selected.documents.length === 0 ? (
              <p className="text-xs text-ink-muted">ยังไม่มีร่างเอกสารในแฟ้มนี้ · เริ่มจากร่างเปล่าหรือเลือกแบบร่างคำฟ้อง/อุทธรณ์/ฎีกาจากคลังสำนวน</p>
            ) : (
              <div className="space-y-3">
                {selected.documents.map((doc) => (
                  <div key={doc.id} className="rounded-lg border border-hairline bg-paper p-3 space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        value={doc.title}
                        onChange={(e) =>
                          patch({
                            documents: selected.documents.map((d) =>
                              d.id === doc.id ? { ...d, title: e.target.value } : d
                            )
                          })
                        }
                        className="min-h-[34px] min-w-0 flex-1 rounded-md border border-hairline bg-surface px-2.5 py-1 text-xs font-semibold text-ink"
                        aria-label="ชื่อเอกสาร"
                      />
                      <button
                        type="button"
                        aria-label={`ลบเอกสาร ${doc.title}`}
                        onClick={() => patch({ documents: selected.documents.filter((d) => d.id !== doc.id) })}
                        className="inline-flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded-md text-ink-muted hover:text-accent"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                      </button>
                    </div>
                    <textarea
                      value={doc.content}
                      onChange={(e) =>
                        patch({
                          documents: selected.documents.map((d) =>
                            d.id === doc.id ? { ...d, content: e.target.value, updatedAt: Date.now() } : d
                          )
                        })
                      }
                      rows={8}
                      placeholder="พิมพ์ร่างเอกสารที่นี่ · บันทึกอัตโนมัติลงเครื่องทุกครั้งที่แก้ไข…"
                      className="font-law block w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm leading-relaxed text-ink"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <label
                        htmlFor={`doc-file-${doc.id}`}
                        className="inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-md border border-hairline bg-surface px-2.5 py-1 text-[11px] font-semibold text-ink-secondary hover:border-accent hover:text-accent"
                      >
                        <Paperclip className="h-3.5 w-3.5" strokeWidth={1.75} />
                        แนบไฟล์ประกอบร่าง
                      </label>
                      <input
                        id={`doc-file-${doc.id}`}
                        type="file"
                        className="sr-only"
                        onChange={(e) => void onDocumentFileChosen(doc.id, e)}
                      />
                      {doc.attachment && (
                        <span className="inline-flex min-h-[32px] items-center gap-2 text-[11px] text-ink-secondary">
                          <span className="inline-flex items-center gap-1">
                            <Paperclip className="h-3 w-3" strokeWidth={1.5} />
                            {doc.attachment.fileName} ({formatFileSize(doc.attachment.size)})
                          </span>
                          <a
                            href={attachmentDataUrl(doc.attachment)}
                            download={doc.attachment.fileName}
                            className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                          >
                            <Download className="h-3 w-3" strokeWidth={1.75} />
                            โหลดไฟล์
                          </a>
                          <button
                            type="button"
                            onClick={() =>
                              patch({
                                documents: selected.documents.map((d) => {
                                  if (d.id !== doc.id) return d;
                                  const { attachment: _drop, ...rest } = d;
                                  void _drop;
                                  return rest;
                                })
                              })
                            }
                            className="inline-flex min-h-[32px] items-center font-medium text-ink-muted hover:text-accent"
                          >
                            เอาไฟล์ออก
                          </button>
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
