import { useEffect, useState } from 'react';
import { Bookmark, BookmarkCheck, Check, ChevronLeft, ChevronRight, Save, X } from 'lucide-react';
import type { DekaEntry, LawSection, SectionCaseLink, SectionDekaCluster } from '../types';
import { db } from '../lib/db';
import {
  inferShardForSectionId,
  loadCasesBySection,
  loadDekasBySection,
  loadDekasIndex,
  loadLawShard,
  loadSectionById
} from '../lib/dataLoader';
import {
  formatLawFullName,
  formatLegalParagraphs,
  formatSectionRef,
  getLawCodeFromSectionId
} from '../lib/lawLabels';

const CCC_SHARD_ORDER = ['ccc-b1', 'ccc-b2', 'ccc-b3a', 'ccc-b3b', 'ccc-b4', 'ccc-b5', 'ccc-b6'];

interface SectionDetailSheetProps {
  sectionId: string | null;
  fontSize: number;
  onClose: () => void;
  onNavigateSection: (sectionId: string) => void;
  onMasteryChange: () => void;
}

export function SectionDetailSheet({
  sectionId,
  fontSize,
  onClose,
  onNavigateSection,
  onMasteryChange
}: SectionDetailSheetProps) {
  const [section, setSection] = useState<LawSection | null>(null);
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
      db.bookmarks.get(sectionId),
      db.notes.get(sectionId),
      db.studyProgress.get(sectionId)
    ])
      .then(async ([sec, shardList, bySec, allDekas, dekasBySec, bm, note, prog]) => {
        if (!active) return;
        setSection(sec);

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

              {relatedDekas.length > 0 && (
                <div className="space-y-2.5 pt-3 border-t border-hairline">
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

              <div className="space-y-2.5 pt-3 border-t border-hairline">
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
