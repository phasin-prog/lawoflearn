import { useEffect, useState } from 'react';
import { Bookmark, BookmarkCheck, Check, ChevronLeft, ChevronRight, PenTool, Save, X } from 'lucide-react';
import type { DekaEntry, LawSection, SectionCaseLink, SectionDekaCluster, SectionGuide } from '../types';
import { db } from '../lib/db';
import {
  inferShardForSectionId,
  loadCasesBySection,
  loadDekasBySection,
  loadDekasIndex,
  loadLawShard,
  loadSectionById,
  loadSectionFamilies,
  loadSectionGuides,
  loadWritingKit
} from '../lib/dataLoader';
import {
  formatLawFullName,
  formatLegalParagraphs,
  formatSectionRef,
  getLawCodeFromSectionId
} from '../lib/lawLabels';
import { resolveSectionGuide } from '../lib/sectionAnalyzer';

const CCC_SHARD_ORDER = ['ccc-b1', 'ccc-b2', 'ccc-b3a', 'ccc-b3b', 'ccc-b4', 'ccc-b5', 'ccc-b6'];

interface SectionDetailSheetProps {
  sectionId: string | null;
  fontSize: number;
  onClose: () => void;
  onNavigateSection: (sectionId: string) => void;
  onMasteryChange: () => void;
  onPracticeSection?: (sectionId: string) => void;
}

export function SectionDetailSheet({
  sectionId,
  fontSize,
  onClose,
  onNavigateSection,
  onMasteryChange,
  onPracticeSection
}: SectionDetailSheetProps) {
  const [section, setSection] = useState<LawSection | null>(null);
  const [guide, setGuide] = useState<SectionGuide | null>(null);
  const [caseLinks, setCaseLinks] = useState<SectionCaseLink[]>([]);
  const [relatedDekas, setRelatedDekas] = useState<DekaEntry[]>([]);
  const [coSections, setCoSections] = useState<string[]>([]);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isMastered, setIsMastered] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [prevSection, setPrevSection] = useState<{ id: string; label: string } | null>(null);
  const [nextSection, setNextSection] = useState<{ id: string; label: string } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!sectionId) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'TEXTAREA' || tag === 'INPUT') return;
      if (e.key === 'ArrowLeft' && prevSection) onNavigateSection(prevSection.id);
      if (e.key === 'ArrowRight' && nextSection) onNavigateSection(nextSection.id);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sectionId, onClose, prevSection, nextSection, onNavigateSection]);

  useEffect(() => {
    if (!sectionId) return;
    let active = true;
    setLoading(true);
    setSavedNotice(false);

    Promise.all([
      loadSectionById(sectionId),
      loadLawShard(inferShardForSectionId(sectionId)).catch(() => [] as LawSection[]),
      loadCasesBySection(),
      loadDekasIndex(),
      loadDekasBySection(),
      loadSectionGuides().catch(() => ({} as Record<string, SectionGuide>)),
      loadSectionFamilies().catch(() => []),
      loadWritingKit().catch(() => null),
      db.bookmarks.get(sectionId),
      db.notes.get(sectionId),
      db.studyProgress.get(sectionId)
    ])
      .then(async ([sec, shardList, bySec, allDekas, dekasBySec, curatedGuides, families, writingKit, bm, note, prog]) => {
        if (!active) return;
        setSection(sec);
        setGuide(sec ? resolveSectionGuide(sec, curatedGuides, families, writingKit?.glossary || []) : null);

        const shardKey = inferShardForSectionId(sectionId);
        const curIdx = shardList.findIndex((s) => s.id === sectionId);
        let prevObj: { id: string; label: string } | null = null;
        let nextObj: { id: string; label: string } | null = null;

        if (curIdx > 0) {
          const p = shardList[curIdx - 1];
          prevObj = { id: p.id, label: `ม.${p.section}` };
        } else if (curIdx === 0 && shardKey.startsWith('ccc-')) {
          const sIdx = CCC_SHARD_ORDER.indexOf(shardKey);
          if (sIdx > 0) {
            const prevShard = await loadLawShard(CCC_SHARD_ORDER[sIdx - 1]).catch(() => []);
            const last = prevShard[prevShard.length - 1];
            if (last) prevObj = { id: last.id, label: `ม.${last.section}` };
          }
        }

        if (curIdx >= 0 && curIdx < shardList.length - 1) {
          const n = shardList[curIdx + 1];
          nextObj = { id: n.id, label: `ม.${n.section}` };
        } else if (curIdx === shardList.length - 1 && shardKey.startsWith('ccc-')) {
          const sIdx = CCC_SHARD_ORDER.indexOf(shardKey);
          if (sIdx >= 0 && sIdx < CCC_SHARD_ORDER.length - 1) {
            const nextShard = await loadLawShard(CCC_SHARD_ORDER[sIdx + 1]).catch(() => []);
            const first = nextShard[0];
            if (first) nextObj = { id: first.id, label: `ม.${first.section}` };
          }
        }

        if (!active) return;
        setPrevSection(prevObj);
        setNextSection(nextObj);

        setCaseLinks(bySec[sectionId] || []);
        const cluster: SectionDekaCluster | undefined = dekasBySec[sectionId];
        if (cluster) {
          const dekaMap = new Map(allDekas.map((d) => [d.id, d]));
          setRelatedDekas(
            cluster.dekaIds.map((id) => dekaMap.get(id)).filter((d): d is DekaEntry => Boolean(d))
          );
          setCoSections(cluster.coSections || []);
        } else {
          setRelatedDekas([]);
          setCoSections([]);
        }
        setIsBookmarked(Boolean(bm));
        setNoteText(note?.content || '');
        setIsMastered((prog?.mastery || 0) >= 1);
      })
      .catch(console.error)
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [sectionId]);

  if (!sectionId) return null;

  async function toggleBookmark() {
    if (!section) return;
    if (isBookmarked) {
      await db.bookmarks.delete(section.id);
      setIsBookmarked(false);
    } else {
      await db.bookmarks.put({
        sectionId: section.id,
        code: section.code,
        section: section.section,
        createdAt: Date.now()
      });
      setIsBookmarked(true);
    }
  }

  async function toggleMastered() {
    if (!section) return;
    const next = !isMastered;
    await db.studyProgress.put({
      sectionId: section.id,
      mastery: next ? 3 : 0,
      lastReviewedAt: Date.now()
    });
    setIsMastered(next);
    onMasteryChange();
  }

  async function saveNote() {
    if (!section) return;
    await db.notes.put({
      sectionId: section.id,
      content: noteText,
      updatedAt: Date.now()
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="section-sheet-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[92vh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-hairline bg-paper overflow-hidden"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-hairline bg-surface">
          <div className="min-w-0 pr-2">
            <span className="text-[11px] font-semibold text-accent block truncate">
              {formatLawFullName(section?.code || getLawCodeFromSectionId(sectionId))}
            </span>
            <h3 id="section-sheet-title" className="text-base font-bold text-ink">
              มาตรา {section?.section || sectionId.split('-')[1]}
            </h3>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={toggleMastered}
              aria-pressed={isMastered}
              className={`min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
                isMastered
                  ? 'bg-ink text-paper border-ink'
                  : 'bg-surface border-hairline text-ink-secondary'
              }`}
            >
              <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
              {isMastered ? 'จำได้แล้ว' : 'จำได้'}
            </button>
            <button
              onClick={toggleBookmark}
              aria-pressed={isBookmarked}
              aria-label={isBookmarked ? 'นำออกจากบุ๊กมาร์ก' : 'เพิ่มในบุ๊กมาร์ก'}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-hairline bg-surface text-ink-secondary"
            >
              {isBookmarked ? (
                <BookmarkCheck className="w-4 h-4 text-accent" strokeWidth={1.75} />
              ) : (
                <Bookmark className="w-4 h-4" strokeWidth={1.5} />
              )}
            </button>
            <button
              onClick={onClose}
              aria-label="ปิดหน้าต่าง"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-hairline bg-surface text-ink-secondary"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {loading ? (
            <div className="py-12 text-center text-xs text-ink-muted">กำลังโหลดตัวบท...</div>
          ) : !section ? (
            <div className="py-12 text-center text-xs text-ink-muted">
              ไม่พบข้อมูลมาตรานี้ในฐานข้อมูลชุดปัจจุบัน ({sectionId})
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  1. ตัวบท (Statutory Text)
                </div>
                {section.hierarchy.length > 0 && (
                  <div className="text-xs font-medium text-ink-muted">
                    {section.hierarchy.join('  /  ')}
                  </div>
                )}

                <div
                  className="font-law border-l-2 border-accent pl-4 text-ink leading-[1.95] space-y-3"
                  style={{ fontSize: `${fontSize}px` }}
                >
                  {formatLegalParagraphs(section.text).map((para, idx) => (
                    <p
                      key={idx}
                      className={/^\([๐-๙0-9]+\)/.test(para) ? 'pl-4' : 'indent-6'}
                    >
                      {para}
                    </p>
                  ))}
                </div>
              </div>

              {(prevSection || nextSection) && (
                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    disabled={!prevSection}
                    onClick={() => prevSection && onNavigateSection(prevSection.id)}
                    className="min-h-[38px] inline-flex items-center gap-1 rounded-lg border border-hairline bg-surface px-3 py-1.5 text-xs font-semibold text-ink disabled:opacity-40 hover:border-accent"
                  >
                    <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
                    {prevSection ? `ก่อนหน้า (${prevSection.label})` : 'มาตราแรก'}
                  </button>
                  <button
                    type="button"
                    disabled={!nextSection}
                    onClick={() => nextSection && onNavigateSection(nextSection.id)}
                    className="min-h-[38px] inline-flex items-center gap-1 rounded-lg border border-hairline bg-surface px-3 py-1.5 text-xs font-semibold text-ink disabled:opacity-40 hover:border-accent"
                  >
                    {nextSection ? `ถัดไป (${nextSection.label})` : 'มาตราสุดท้าย'}
                    <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                </div>
              )}

              {section.relatedSections.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-ink-muted">
                    มาตราเชื่อมโยงในตัวบท
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {section.relatedSections.map((relId) => (
                      <button
                        key={relId}
                        onClick={() => onNavigateSection(relId)}
                        className="min-h-[34px] px-2.5 py-1 rounded-md border border-hairline bg-surface text-xs font-medium text-ink hover:border-accent"
                      >
                        ม.{relId.split('-')[1]}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {guide && (
                <div className="space-y-3 pt-2 border-t border-hairline">
                  <div className="rounded-xl border border-hairline bg-surface p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-bold text-ink">
                        2. องค์ประกอบ (Elements)
                      </h4>
                      <span className="rounded border border-hairline bg-paper px-2 py-0.5 text-[10px] font-medium text-ink-muted">
                        {guide.isCurated ? 'วิเคราะห์เจาะลึก' : 'สกัดอัตโนมัติ'}
                      </span>
                    </div>
                    <ol className="space-y-1.5 text-xs text-ink-secondary leading-relaxed list-decimal pl-4">
                      {guide.elements.map((el, i) => (
                        <li key={i}>{el}</li>
                      ))}
                    </ol>
                    <div className="rounded-lg border border-hairline bg-paper p-2.5 text-xs text-ink leading-relaxed">
                      <strong className="text-accent">ผลทางกฎหมาย: </strong>
                      {guide.legalEffect}
                    </div>
                  </div>

                  <div className="rounded-xl border border-hairline bg-surface p-4 space-y-1.5">
                    <h4 className="text-xs font-bold text-ink">
                      3. หลักกฎหมาย (Legal Principles)
                    </h4>
                    <p className="text-xs text-ink-secondary leading-relaxed">
                      {guide.principle}
                    </p>
                  </div>

                  <div className="rounded-xl border border-hairline bg-surface p-4 space-y-2.5">
                    <h4 className="text-xs font-bold text-ink">
                      4. การตีความและขอบเขต (Interpretation)
                    </h4>
                    {guide.interpretation.keyTerms.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-semibold text-ink-muted">
                          ความหมายคำสำคัญ:
                        </div>
                        <div className="space-y-1">
                          {guide.interpretation.keyTerms.map((kt, i) => (
                            <div
                              key={i}
                              className="rounded-lg border border-hairline bg-paper px-2.5 py-2 text-xs text-ink-secondary leading-relaxed"
                            >
                              <strong className="text-ink">{kt.term}: </strong>
                              {kt.meaning}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="text-xs text-ink-secondary leading-relaxed">
                      <strong className="text-ink">ขอบเขตการใช้บังคับ: </strong>
                      {guide.interpretation.scope}
                    </div>
                    {guide.interpretation.exceptions.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-[11px] font-semibold text-accent">
                          ข้อยกเว้น / ข้อจำกัด:
                        </div>
                        <ul className="space-y-1 text-xs text-ink-secondary leading-relaxed list-disc pl-4">
                          {guide.interpretation.exceptions.map((ex, i) => (
                            <li key={i}>{ex}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="space-y-3 pt-3 border-t border-hairline">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                    5. การปรับใช้ (Application)
                  </div>
                  {onPracticeSection && (
                    <button
                      type="button"
                      onClick={() => onPracticeSection(section.id)}
                      className="min-h-[34px] inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <PenTool className="w-3.5 h-3.5" strokeWidth={1.5} />
                      ฝึกเขียนโจทย์มาตรานี้
                    </button>
                  )}
                </div>

                {relatedDekas.length > 0 && (
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-semibold text-accent">
                      คำพิพากษาศาลฎีกาที่เกี่ยวข้อง ({relatedDekas.length})
                    </h4>
                    <div className="space-y-2">
                      {relatedDekas.map((d) => (
                        <div
                          key={d.id}
                          className="rounded-xl border border-hairline bg-surface p-3.5 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-ink">ฎีกาที่ {d.dekaNo}</span>
                            <span className="text-ink-muted">{d.relationType}</span>
                          </div>
                          <div className="text-xs font-semibold text-ink">{d.title}</div>
                          <p className="text-xs text-ink-secondary leading-relaxed">{d.holding}</p>
                        </div>
                      ))}
                    </div>

                    {coSections.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-xs text-ink-muted">มาตราพ่วง:</span>
                        {coSections.map((coId) => (
                          <button
                            key={coId}
                            onClick={() => onNavigateSection(coId)}
                            className="min-h-[32px] px-2.5 py-1 rounded-md border border-hairline bg-surface text-xs font-medium text-ink hover:border-accent"
                          >
                            {formatSectionRef(coId)}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-2.5">
                  <h4 className="text-xs font-semibold text-ink-muted">
                    ตัวอย่างจากงานคดีจริง ({caseLinks.length})
                  </h4>
                  {caseLinks.length === 0 ? (
                    <p className="text-xs text-ink-muted">
                      ยังไม่มีเอกสารคดีที่อ้างถึงมาตรานี้โดยตรงในคลังตัวอย่าง
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {caseLinks.map((c) => (
                        <div
                          key={c.id}
                          className="rounded-xl border border-hairline bg-surface p-3.5 space-y-1.5"
                        >
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-semibold text-accent">{c.docType}</span>
                            <span className="font-semibold text-ink truncate">{c.title}</span>
                          </div>
                          <p className="text-xs text-ink-secondary leading-relaxed">“{c.excerpt}”</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-hairline space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="section-note-input" className="text-xs font-semibold text-ink-muted">
                    บันทึกย่อส่วนตัว
                  </label>
                  {savedNotice && (
                    <span className="text-xs font-semibold text-success">บันทึกแล้ว</span>
                  )}
                </div>
                <textarea
                  id="section-note-input"
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  rows={3}
                  placeholder="จดหลักกฎหมายย่อ หรือข้อสังเกตจากฎีกา..."
                  className="w-full rounded-xl border border-hairline bg-surface p-3 text-xs text-ink"
                />
                <button
                  onClick={saveNote}
                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-paper"
                >
                  <Save className="w-3.5 h-3.5" strokeWidth={1.5} />
                  บันทึกโน้ต
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
