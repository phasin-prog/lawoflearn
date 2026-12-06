import { useEffect, useState } from 'react';
import { Bookmark, BookmarkCheck, Check, Save, X } from 'lucide-react';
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
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-[2px]">
      <div className="w-full max-w-2xl max-h-[92vh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5] dark:bg-[#111113] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B]">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8B1E24] dark:text-[#E06C75]">
              {section?.code?.toUpperCase() || sectionId.split('-')[0].toUpperCase()}
            </span>
            <h3 className="text-base font-bold text-[#18181B] dark:text-[#F4F4F5]">
              มาตรา {section?.section || sectionId.split('-')[1]}
            </h3>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={toggleMastered}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
                isMastered
                  ? 'bg-[#18181B] text-white border-[#18181B] dark:bg-[#F4F4F5] dark:text-[#111113] dark:border-[#F4F4F5]'
                  : 'bg-white dark:bg-[#18181B] border-[#E6E3DC] dark:border-[#2A2A2F] text-[#52525B] dark:text-[#A1A1AA]'
              }`}
            >
              <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
              {isMastered ? 'จำได้แล้ว' : 'จำได้'}
            </button>
            <button
              onClick={toggleBookmark}
              className="p-2 rounded-lg border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] text-[#52525B] dark:text-[#A1A1AA]"
              aria-label="บุ๊กมาร์ก"
            >
              {isBookmarked ? (
                <BookmarkCheck className="w-4 h-4 text-[#8B1E24] dark:text-[#E06C75]" strokeWidth={1.75} />
              ) : (
                <Bookmark className="w-4 h-4" strokeWidth={1.5} />
              )}
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] text-[#52525B] dark:text-[#A1A1AA]"
              aria-label="ปิด"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {loading ? (
            <div className="py-12 text-center text-xs text-[#71717A]">กำลังโหลดตัวบท...</div>
          ) : !section ? (
            <div className="py-12 text-center text-xs text-[#71717A]">
              ไม่พบข้อมูลมาตรานี้ในฐานข้อมูลชุดปัจจุบัน ({sectionId})
            </div>
          ) : (
            <>
              {/* Hierarchy Breadcrumbs */}
              {section.hierarchy.length > 0 && (
                <div className="text-[11px] font-medium text-[#71717A] dark:text-[#A1A1AA]">
                  {section.hierarchy.join('  /  ')}
                </div>
              )}

              {/* Book-Style Law Text */}
              <div
                className="font-law border-l-2 border-[#8B1E24] dark:border-[#E06C75] pl-4 text-[#18181B] dark:text-[#F4F4F5] leading-[1.85] whitespace-pre-line"
                style={{ fontSize: `${fontSize}px` }}
              >
                {section.text}
              </div>

              {/* Related Sections */}
              {section.relatedSections.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA]">
                    มาตราเชื่อมโยงในตัวบท
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {section.relatedSections.map((relId) => (
                      <button
                        key={relId}
                        onClick={() => onNavigateSection(relId)}
                        className="px-2.5 py-1 rounded-md border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] text-xs font-medium text-[#18181B] dark:text-[#F4F4F5] hover:border-[#8B1E24]"
                      >
                        ม.{relId.split('-')[1]}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Related Dekas Map */}
              {relatedDekas.length > 0 && (
                <div className="space-y-2.5 pt-2 border-t border-[#E6E3DC] dark:border-[#2A2A2F]">
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#8B1E24] dark:text-[#E06C75]">
                    คำพิพากษาศาลฎีกาที่เกี่ยวข้อง ({relatedDekas.length})
                  </h4>
                  <div className="space-y-2">
                    {relatedDekas.map((d) => (
                      <div
                        key={d.id}
                        className="rounded-xl border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] p-3.5 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold text-[#18181B] dark:text-[#F4F4F5]">
                            ฎีกาที่ {d.dekaNo}
                          </span>
                          <span className="text-[#71717A] dark:text-[#A1A1AA]">{d.relationType}</span>
                        </div>
                        <div className="text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                          {d.title}
                        </div>
                        <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                          {d.holding}
                        </p>
                      </div>
                    ))}
                  </div>

                  {coSections.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[11px] text-[#71717A]">มาตราพ่วง:</span>
                      {coSections.map((coId) => (
                        <button
                          key={coId}
                          onClick={() => onNavigateSection(coId)}
                          className="px-2 py-0.5 rounded-md border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] text-[11px] font-medium text-[#18181B] dark:text-[#F4F4F5] hover:border-[#8B1E24]"
                        >
                          {coId.replace('-', ' ม.')}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Real Case Bridge */}
              <div className="space-y-2.5 pt-2 border-t border-[#E6E3DC] dark:border-[#2A2A2F]">
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA]">
                  ตัวอย่างจากงานคดีจริง ({caseLinks.length})
                </h4>
                {caseLinks.length === 0 ? (
                  <p className="text-xs text-[#71717A]">
                    ยังไม่มีเอกสารคดีที่อ้างถึงมาตรานี้โดยตรงในคลังตัวอย่าง
                  </p>
                ) : (
                  <div className="space-y-2">
                    {caseLinks.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-xl border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] p-3.5 space-y-1.5"
                      >
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-[10px] font-semibold uppercase text-[#8B1E24] dark:text-[#E06C75]">
                            {c.docType}
                          </span>
                          <span className="font-semibold text-[#18181B] dark:text-[#F4F4F5] truncate">
                            {c.title}
                          </span>
                        </div>
                        <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                          “{c.excerpt}”
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Personal Note */}
              <div className="pt-2 border-t border-[#E6E3DC] dark:border-[#2A2A2F] space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA]">
                    บันทึกย่อส่วนตัว
                  </label>
                  {savedNotice && (
                    <span className="text-xs font-semibold text-[#166534] dark:text-emerald-400">
                      บันทึกแล้ว
                    </span>
                  )}
                </div>
                <textarea
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  rows={3}
                  placeholder="จดหลักกฎหมายย่อ หรือข้อสังเกตจากฎีกา..."
                  className="w-full rounded-xl border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] p-3 text-xs text-[#18181B] dark:text-[#F4F4F5] focus:outline-none focus:border-[#8B1E24]"
                />
                <button
                  onClick={saveNote}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#18181B] dark:bg-[#F4F4F5] px-3.5 py-2 text-xs font-semibold text-white dark:text-[#111113]"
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
