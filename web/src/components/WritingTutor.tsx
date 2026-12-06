import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Eye, EyeOff, Search } from 'lucide-react';
import type { WritingKit } from '../types';
import { loadWritingKit } from '../lib/dataLoader';

interface WritingTutorProps {
  initialSubTab?: 'guide' | 'polish' | 'glossary';
  onOpenSection: (sectionId: string) => void;
}

const STAGE_LABELS: Record<string, string> = {
  rule: 'วางหลักกฎหมาย',
  fact: 'เชื่อมเข้าอุทาหรณ์',
  apply: 'ปรับบทและให้เหตุผล',
  rebut: 'หักล้าง / ข้อยกเว้น',
  conclude: 'สรุปฟันธง'
};

export function WritingTutor({ initialSubTab = 'guide', onOpenSection }: WritingTutorProps) {
  const [kit, setKit] = useState<WritingKit | null>(null);
  const [subTab, setSubTab] = useState<'guide' | 'polish' | 'glossary'>(initialSubTab);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [drillInputs, setDrillInputs] = useState<Record<string, string>>({});
  const [revealedDrills, setRevealedDrills] = useState<Record<string, boolean>>({});

  const [glossaryQuery, setGlossaryQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    loadWritingKit().then(setKit).catch(console.error);
  }, []);

  const categories = useMemo(() => {
    if (!kit) return ['ALL'];
    return ['ALL', ...new Set(kit.glossary.map((g) => g.category))];
  }, [kit]);

  const filteredGlossary = useMemo(() => {
    if (!kit) return [];
    const q = glossaryQuery.trim().toLowerCase();
    return kit.glossary.filter((g) => {
      if (categoryFilter !== 'ALL' && g.category !== categoryFilter) return false;
      if (q) {
        const hay = `${g.term} ${g.plainThai} ${g.meaning} ${g.usageExample} ${g.relatedTerms.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [kit, glossaryQuery, categoryFilter]);

  function copyPhrase(id: string, text: string) {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  if (!kit) {
    return <div className="py-10 text-center text-xs text-[#71717A]">กำลังโหลดชุดติวการเขียนตอบ...</div>;
  }

  return (
    <div className="space-y-4">
      {/* Minimal Sub-navigation */}
      <div className="flex gap-4 border-b border-[#E6E3DC] dark:border-[#2A2A2F]">
        {[
          { key: 'guide', label: 'โครงสร้างข้อเขียน' },
          { key: 'polish', label: 'เกลาภาษากฎหมาย' },
          { key: 'glossary', label: `คลังศัพท์ (${kit.glossary.length})` }
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setSubTab(t.key as 'guide' | 'polish' | 'glossary')}
            className={`pb-2 text-xs font-semibold border-b-2 transition ${
              subTab === t.key
                ? 'border-[#8B1E24] text-[#8B1E24] dark:border-[#E06C75] dark:text-[#E06C75]'
                : 'border-transparent text-[#71717A] dark:text-[#A1A1AA]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Essay Structure & Connectors */}
      {subTab === 'guide' && (
        <div className="space-y-4">
          <div className="space-y-3">
            {kit.essaySteps.map((st) => (
              <div
                key={st.step}
                className="rounded-xl border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] p-4 space-y-2"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h4 className="text-sm font-bold text-[#18181B] dark:text-[#F4F4F5]">{st.title}</h4>
                  <span className="text-[11px] font-semibold text-[#8B1E24] dark:text-[#E06C75]">
                    {st.weight}
                  </span>
                </div>
                <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">{st.goal}</p>
                <ul className="space-y-1 text-xs text-[#52525B] dark:text-[#A1A1AA] list-disc pl-4">
                  {st.tips.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
                <div className="border-l-2 border-[#8B1E24] dark:border-[#E06C75] pl-3 text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
                  <strong className="text-[#8B1E24] dark:text-[#E06C75]">จุดเสียคะแนน: </strong>
                  {st.pitfalls.join(' · ')}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] p-4 space-y-3">
            <h4 className="text-xs font-bold text-[#18181B] dark:text-[#F4F4F5]">
              คำเชื่อมมาตรฐาน (แตะเพื่อคัดลอก)
            </h4>
            {(['rule', 'fact', 'apply', 'rebut', 'conclude'] as const).map((stage) => (
              <div key={stage} className="space-y-1.5">
                <div className="text-[11px] font-semibold text-[#8B1E24] dark:text-[#E06C75]">
                  {STAGE_LABELS[stage]}
                </div>
                <div className="space-y-1.5">
                  {kit.connectors
                    .filter((c) => c.stage === stage)
                    .map((c) => (
                      <button
                        key={c.id}
                        onClick={() => copyPhrase(c.id, c.label)}
                        className="w-full text-left flex items-center justify-between gap-2 rounded-lg border border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5] dark:bg-[#222226] px-3 py-2 hover:border-[#8B1E24] transition"
                      >
                        <div>
                          <div className="text-xs font-medium text-[#18181B] dark:text-[#F4F4F5]">
                            “{c.label}”
                          </div>
                          <div className="text-[10px] text-[#71717A]">{c.note}</div>
                        </div>
                        {copiedId === c.id ? (
                          <Check className="w-3.5 h-3.5 text-[#166534] dark:text-emerald-400 shrink-0" strokeWidth={1.75} />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-[#71717A] shrink-0" strokeWidth={1.5} />
                        )}
                      </button>
                    ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: Plain -> Legal Polish Drills */}
      {subTab === 'polish' && (
        <div className="space-y-3">
          {kit.polishDrills.map((d, idx) => {
            const isOpen = Boolean(revealedDrills[d.id]);
            return (
              <div
                key={d.id}
                className="rounded-xl border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] p-4 space-y-2.5"
              >
                <div className="text-[11px] font-semibold text-[#8B1E24] dark:text-[#E06C75]">
                  แบบฝึกที่ {idx + 1} · {d.course}
                </div>
                <div className="border-l-2 border-[#E6E3DC] dark:border-[#2A2A2F] pl-3 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                  <strong className="text-[#18181B] dark:text-[#F4F4F5]">ภาษาพูด: </strong>“{d.plain}”
                </div>
                <div className="text-[11px] text-[#71717A]">คำใบ้: {d.hint}</div>
                <textarea
                  rows={2}
                  value={drillInputs[d.id] || ''}
                  onChange={(e) => setDrillInputs((p) => ({ ...p, [d.id]: e.target.value }))}
                  placeholder="ลองเรียบเรียงเป็นภาษากฎหมายด้วยตนเอง..."
                  className="w-full rounded-lg border border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5] dark:bg-[#111113] p-2.5 text-xs focus:outline-none focus:border-[#8B1E24]"
                />
                <button
                  onClick={() => setRevealedDrills((p) => ({ ...p, [d.id]: !p[d.id] }))}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#18181B] dark:bg-[#F4F4F5] px-3 py-1.5 text-xs font-semibold text-white dark:text-[#111113]"
                >
                  {isOpen ? <EyeOff className="w-3.5 h-3.5" strokeWidth={1.5} /> : <Eye className="w-3.5 h-3.5" strokeWidth={1.5} />}
                  {isOpen ? 'ซ่อนสำนวนมาตรฐาน' : 'เทียบสำนวนภาษากฎหมาย'}
                </button>

                {isOpen && (
                  <div className="border-l-2 border-[#166534] pl-3 space-y-2 pt-1">
                    <div className="font-law text-xs text-[#18181B] dark:text-[#F4F4F5] leading-relaxed">
                      <strong className="font-sans text-[#166534] dark:text-emerald-400">
                        ภาษากฎหมาย:{' '}
                      </strong>
                      {d.model}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {d.sections.map((secId) => (
                        <button
                          key={secId}
                          onClick={() => onOpenSection(secId)}
                          className="rounded-md border border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5] dark:bg-[#222226] px-2 py-0.5 text-[11px] font-medium text-[#18181B] dark:text-[#F4F4F5]"
                        >
                          อ่าน {secId.replace('-', ' ม.')}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: Legal Glossary & Related Terms */}
      {subTab === 'glossary' && (
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
            <input
              type="search"
              value={glossaryQuery}
              onChange={(e) => setGlossaryQuery(e.target.value)}
              placeholder="ค้นคำศัพท์ภาษากฎหมาย หรือคำภาษาพูด..."
              className="w-full rounded-lg border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] pl-9 pr-3 py-2 text-xs text-[#18181B] dark:text-[#F4F4F5] focus:outline-none focus:border-[#8B1E24]"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`shrink-0 px-2.5 py-1 rounded-md text-[11px] font-medium border ${
                  categoryFilter === cat
                    ? 'bg-[#18181B] text-white border-[#18181B] dark:bg-[#F4F4F5] dark:text-[#111113]'
                    : 'bg-white dark:bg-[#18181B] text-[#52525B] dark:text-[#A1A1AA] border-[#E6E3DC] dark:border-[#2A2A2F]'
                }`}
              >
                {cat === 'ALL' ? 'ทุกหมวด' : cat}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            {filteredGlossary.map((g) => (
              <article
                key={g.id}
                className="rounded-xl border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-[#8B1E24] dark:text-[#E06C75]">
                    {g.category} · {g.course}
                  </span>
                  {g.archiveCount > 0 && (
                    <span className="text-[#71717A]">พบในคลังคดี {g.archiveCount} เรื่อง</span>
                  )}
                </div>

                <h4 className="text-sm font-bold text-[#18181B] dark:text-[#F4F4F5]">{g.term}</h4>
                <div className="text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
                  ภาษาพูด: “{g.plainThai}”
                </div>

                <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">{g.meaning}</p>
                <div className="font-law border-l-2 border-[#E6E3DC] dark:border-[#2A2A2F] pl-3 text-xs text-[#18181B] dark:text-[#F4F4F5] leading-relaxed">
                  “{g.usageExample}”
                </div>

                {g.relatedTerms.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <span className="text-[10px] font-semibold text-[#71717A]">คำที่เกี่ยวข้อง:</span>
                    {g.relatedTerms.map((rt) => (
                      <button
                        key={rt}
                        onClick={() => {
                          setCategoryFilter('ALL');
                          setGlossaryQuery(rt.split('(')[0].trim());
                        }}
                        className="px-2 py-0.5 rounded-md border border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5] dark:bg-[#222226] text-[10px] font-medium text-[#18181B] dark:text-[#F4F4F5] hover:border-[#8B1E24]"
                      >
                        {rt}
                      </button>
                    ))}
                  </div>
                )}

                {g.relatedSections.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {g.relatedSections.map((secId) => (
                      <button
                        key={secId}
                        onClick={() => onOpenSection(secId)}
                        className="px-2 py-0.5 rounded-md border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] text-[10px] font-semibold text-[#8B1E24] dark:text-[#E06C75]"
                      >
                        {secId.replace('-', ' ม.')}
                      </button>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
