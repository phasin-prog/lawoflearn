import { useEffect, useState } from 'react';
import { Bookmark, BookmarkCheck, Briefcase, CheckCircle2, GitBranch, Link2, Save, X } from 'lucide-react';
import type { DekaEntry, LawSection, SectionCaseLink, SectionDekaCluster } from '../types';
import { db } from '../lib/db';
import { loadCasesBySection, loadDekasBySection, loadDekasIndex, loadSectionById } from '../lib/dataLoader';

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
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!sectionId) return;
    let active = true;
    setLoading(true);
    setSavedNotice(false);

    Promise.all([
      loadSectionById(sectionId),
      loadCasesBySection(),
      loadDekasIndex(),
      loadDekasBySection(),
      db.bookmarks.get(sectionId),
      db.notes.get(sectionId),
      db.studyProgress.get(sectionId)
    ])
      .then(([sec, bySec, allDekas, dekasBySec, bm, note, prog]) => {
        if (!active) return;
        setSection(sec);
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
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs">
      <div className="w-full max-w-2xl max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80">
          <div>
            <span className="text-xs font-bold uppercase text-blue-700 dark:text-blue-400">
              {section?.code?.toUpperCase() || sectionId.split('-')[0].toUpperCase()}
            </span>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              มาตรา {section?.section || sectionId.split('-')[1]}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleMastered}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                isMastered
                  ? 'bg-emerald-100 border-emerald-300 text-emerald-800 dark:bg-emerald-900/40 dark:border-emerald-700 dark:text-emerald-200'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              {isMastered ? 'จำได้แล้ว' : 'ทำเครื่องหมายจำได้'}
            </button>
            <button
              onClick={toggleBookmark}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
              aria-label="บุ๊กมาร์ก"
            >
              {isBookmarked ? (
                <BookmarkCheck className="w-4 h-4 text-amber-500" />
              ) : (
                <Bookmark className="w-4 h-4" />
              )}
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-200/70 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
              aria-label="ปิด"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {loading ? (
            <div className="py-10 text-center text-sm text-slate-500">กำลังโหลดตัวบท...</div>
          ) : !section ? (
            <div className="py-10 text-center text-sm text-slate-500">
              ไม่พบข้อมูลมาตรานี้ในฐานข้อมูลชุดปัจจุบัน ({sectionId})
            </div>
          ) : (
            <>
              {/* Hierarchy tags */}
              {section.hierarchy.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {section.hierarchy.map((h) => (
                    <span
                      key={h}
                      className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300"
                    >
                      {h}
                    </span>
                  ))}
                </div>
              )}

              {/* Law Text */}
              <div
                className="rounded-2xl bg-blue-50/70 dark:bg-slate-800 border border-blue-100 dark:border-slate-700 p-4 text-slate-900 dark:text-slate-100 leading-relaxed whitespace-pre-line"
                style={{ fontSize: `${fontSize}px` }}
              >
                {section.text}
              </div>

              {/* Related Sections */}
              {section.relatedSections.length > 0 && (
                <div>
                  <h4 className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                    <Link2 className="w-3.5 h-3.5 text-blue-600" />
                    มาตราเชื่อมโยงในตัวบท
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {section.relatedSections.map((relId) => (
                      <button
                        key={relId}
                        onClick={() => onNavigateSection(relId)}
                        className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-900/40 text-xs font-semibold text-indigo-800 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-700"
                      >
                        ม.{relId.split('-')[1]}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Related Dekas Map */}
              {relatedDekas.length > 0 && (
                <div>
                  <h4 className="flex items-center gap-1.5 text-xs font-bold text-blue-800 dark:text-blue-300 mb-2">
                    <GitBranch className="w-4 h-4" />
                    ผังคำพิพากษาศาลฎีกาที่เกี่ยวข้อง ({relatedDekas.length} ฎีกา)
                  </h4>
                  <div className="space-y-2 border-l-2 border-blue-300 dark:border-blue-700 pl-3 ml-1.5">
                    {relatedDekas.map((d) => (
                      <div
                        key={d.id}
                        className="rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/20 p-3 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded bg-blue-900 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                            ฎีกาที่ {d.dekaNo}
                          </span>
                          <span className="text-[10px] font-semibold text-blue-700 dark:text-blue-300">
                            {d.relationType}
                          </span>
                        </div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">{d.title}</div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                          {d.holding}
                        </p>
                      </div>
                    ))}
                  </div>
                  {coSections.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-slate-500">มาตราพ่วงในฎีกา:</span>
                      {coSections.map((coId) => (
                        <button
                          key={coId}
                          onClick={() => onNavigateSection(coId)}
                          className="px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700 text-[11px] font-bold text-amber-800 dark:text-amber-200"
                        >
                          {coId.replace('-', ' ม.')}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Real Case Bridge */}
              <div>
                <h4 className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300 mb-2">
                  <Briefcase className="w-4 h-4" />
                  ตัวอย่างจากงานคดีจริง ({caseLinks.length} ตัวอย่าง)
                </h4>
                {caseLinks.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    ยังไม่มีเอกสารคดีที่อ้างถึงมาตรานี้โดยตรงในคลังตัวอย่าง
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {caseLinks.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/50 dark:bg-amber-950/20 p-3"
                      >
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
                          <span className="rounded bg-amber-200/80 dark:bg-amber-800 px-1.5 py-0.5 text-[10px]">
                            {c.docType}
                          </span>
                          <span className="truncate">{c.title}</span>
                        </div>
                        <p className="mt-1.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                          “{c.excerpt}”
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Personal Note (IndexedDB) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    โน้ตย่อส่วนตัว (บันทึกในเครื่อง)
                  </label>
                  {savedNotice && (
                    <span className="text-xs font-semibold text-emerald-600">บันทึกแล้ว!</span>
                  )}
                </div>
                <textarea
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  rows={3}
                  placeholder="จดหลักกฎหมายย่อ หรือข้อสังเกตจากฎีกา..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={saveNote}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-blue-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                >
                  <Save className="w-3.5 h-3.5" />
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
