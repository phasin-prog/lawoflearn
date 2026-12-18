import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Eye, EyeOff, Search } from 'lucide-react';
import type { WritingKit } from '../types';
import { loadWritingKit } from '../lib/dataLoader';
import { formatLawCode, formatSectionRef, getLawCodeFromSectionId } from '../lib/lawLabels';
import { handleTabListKeyDown } from '../lib/a11y';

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
  const [connectorStageFilter, setConnectorStageFilter] = useState<'ALL' | 'rule' | 'fact' | 'apply' | 'rebut' | 'conclude'>('ALL');
  const [drillLawCodeFilter, setDrillLawCodeFilter] = useState('ALL');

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

  const drillLawCodes = useMemo(() => {
    if (!kit) return ['ALL'];
    const codes = kit.polishDrills
      .map((d) => getLawCodeFromSectionId(d.sections[0] || 'ccc-1'))
      .filter(Boolean);
    return ['ALL', ...new Set(codes)];
  }, [kit]);

  const filteredDrills = useMemo(() => {
    if (!kit) return [];
    if (drillLawCodeFilter === 'ALL') return kit.polishDrills;
    return kit.polishDrills.filter(
      (d) => getLawCodeFromSectionId(d.sections[0] || 'ccc-1') === drillLawCodeFilter
    );
  }, [kit, drillLawCodeFilter]);

  function copyPhrase(id: string, text: string) {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  if (!kit) {
    return <div className="py-10 text-center text-xs text-ink-muted">กำลังโหลดชุดติวการเขียนตอบ...</div>;
  }

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="หมวดติวเขียนตอบ"
        onKeyDown={(e) =>
          handleTabListKeyDown(
            e,
            ['guide', 'polish', 'glossary'] as const,
            subTab,
            (next) => setSubTab(next)
          )
        }
        className="flex gap-4 overflow-x-auto border-b border-hairline"
      >
        {[
          { key: 'guide', label: `โครงสร้าง & วลีเชื่อม (${kit.connectors.length})` },
          { key: 'polish', label: `เกลาภาษา (${kit.polishDrills.length})` },
          { key: 'glossary', label: `คลังศัพท์ & ถ้อยคำ (${kit.glossary.length})` }
        ].map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={subTab === t.key}
            tabIndex={subTab === t.key ? 0 : -1}
            onClick={() => setSubTab(t.key as 'guide' | 'polish' | 'glossary')}
            className={`min-h-[34px] shrink-0 whitespace-nowrap pb-2 text-xs font-semibold border-b-2 transition ${
              subTab === t.key ? 'border-accent text-accent' : 'border-transparent text-ink-muted'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'guide' && (
        <div className="space-y-4">
          <div className="space-y-3">
            {kit.essaySteps.map((st) => (
              <div key={st.step} className="rounded-xl border border-hairline bg-surface p-4 space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <h4 className="text-sm font-bold text-ink">{st.title}</h4>
                  <span className="tabular-nums text-xs font-semibold text-accent">{st.weight}</span>
                </div>
                <p className="text-xs text-ink-secondary leading-relaxed">{st.goal}</p>
                <ul className="space-y-1 text-xs text-ink-secondary list-disc pl-4">
                  {st.tips.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
                <div className="border-l-2 border-accent pl-3 text-xs text-ink-secondary">
                  <strong className="text-accent">จุดเสียคะแนน: </strong>
                  {st.pitfalls.join(' · ')}
                </div>
              </div>
            ))}
          </div>

          {kit.pleadingTemplates && kit.pleadingTemplates.length > 0 && (
            <div className="rounded-xl border border-hairline bg-surface p-4 space-y-3">
              <h4 className="text-xs font-bold text-ink">
                โครงสร้างคำฟ้อง-คำร้อง (สำหรับสอบตั๋วทนาย & งานคดี)
              </h4>
              <div className="space-y-3">
                {kit.pleadingTemplates.map((pl) => (
                  <div key={pl.id} className="rounded-lg border border-hairline bg-paper p-3 space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-bold text-ink">{pl.title}</span>
                      <span className="text-[11px] font-medium text-accent">{pl.examTarget}</span>
                    </div>
                    <ul className="space-y-1 text-xs text-ink-secondary list-disc pl-4">
                      {pl.parts.map((pt, i) => (
                        <li key={i}>{pt}</li>
                      ))}
                    </ul>
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {pl.sections.map((secId) => (
                        <button
                          key={secId}
                          onClick={() => onOpenSection(secId)}
                          className="min-h-[32px] px-2 py-0.5 rounded-md border border-hairline bg-surface text-[11px] font-medium text-ink hover:border-accent"
                        >
                          อ่าน {formatSectionRef(secId)}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-xl border border-hairline bg-surface p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h4 className="text-xs font-bold text-ink">
                คลังคำเชื่อมและถ้อยคำมาตรฐาน (แตะเพื่อคัดลอก)
              </h4>
              <span className="tabular-nums text-[11px] text-ink-muted">
                {kit.connectors.length} วลี
              </span>
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-0.5">
              {(['ALL', 'rule', 'fact', 'apply', 'rebut', 'conclude'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setConnectorStageFilter(st)}
                  className={`min-h-[32px] shrink-0 px-2.5 py-1 rounded-md text-[11px] font-medium border ${
                    connectorStageFilter === st
                      ? 'bg-ink text-paper border-ink'
                      : 'bg-paper text-ink-secondary border-hairline'
                  }`}
                >
                  {st === 'ALL' ? 'ทุกขั้นตอน' : STAGE_LABELS[st]}
                </button>
              ))}
            </div>
            {(['rule', 'fact', 'apply', 'rebut', 'conclude'] as const)
              .filter((stage) => connectorStageFilter === 'ALL' || connectorStageFilter === stage)
              .map((stage) => (
              <div key={stage} className="space-y-1.5">
                <div className="text-xs font-semibold text-accent">{STAGE_LABELS[stage]}</div>
                <div className="space-y-1.5">
                  {kit.connectors
                    .filter((c) => c.stage === stage)
                    .map((c) => (
                      <button
                        key={c.id}
                        onClick={() => copyPhrase(c.id, c.label)}
                        className="min-h-[42px] w-full text-left flex items-center justify-between gap-2 rounded-lg border border-hairline bg-subtle px-3 py-2 hover:border-accent transition"
                      >
                        <div>
                          <div className="text-xs font-medium text-ink">“{c.label}”</div>
                          <div className="text-[11px] text-ink-muted">{c.note}</div>
                        </div>
                        {copiedId === c.id ? (
                          <Check className="w-3.5 h-3.5 text-success shrink-0" strokeWidth={1.75} />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-ink-muted shrink-0" strokeWidth={1.5} />
                        )}
                      </button>
                    ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'polish' && (
        <div className="space-y-3">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {drillLawCodes.map((code) => (
              <button
                key={code}
                onClick={() => setDrillLawCodeFilter(code)}
                className={`min-h-[32px] shrink-0 px-2.5 py-1 rounded-md text-xs font-medium border ${
                  drillLawCodeFilter === code
                    ? 'bg-ink text-paper border-ink'
                    : 'bg-surface text-ink-secondary border-hairline'
                }`}
              >
                {code === 'ALL' ? `ทุกประมวลฯ (${kit.polishDrills.length})` : formatLawCode(code)}
              </button>
            ))}
          </div>

          {filteredDrills.map((d, idx) => {
            const isOpen = Boolean(revealedDrills[d.id]);
            const lawCode = getLawCodeFromSectionId(d.sections[0] || 'ccc-1');
            return (
              <div key={d.id} className="rounded-xl border border-hairline bg-surface p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-accent">
                    แบบฝึกที่ {idx + 1} · {formatLawCode(lawCode)}
                  </span>
                  <span className="rounded border border-hairline bg-paper px-1.5 py-0.5 text-[11px] font-medium text-ink-muted">
                    Tag: {d.course}
                  </span>
                </div>
                <div className="border-l-2 border-hairline pl-3 text-xs text-ink-secondary">
                  <strong className="text-ink">ภาษาพูด: </strong>“{d.plain}”
                </div>
                <div className="text-xs text-ink-muted">คำใบ้: {d.hint}</div>
                <textarea
                  rows={2}
                  aria-label={`คำตอบแบบฝึกที่ ${idx + 1}`}
                  value={drillInputs[d.id] || ''}
                  onChange={(e) => setDrillInputs((p) => ({ ...p, [d.id]: e.target.value }))}
                  placeholder="ลองเรียบเรียงเป็นภาษากฎหมายด้วยตนเอง..."
                  className="w-full rounded-lg border border-hairline bg-paper p-2.5 text-xs text-ink"
                />
                <button
                  onClick={() => setRevealedDrills((p) => ({ ...p, [d.id]: !p[d.id] }))}
                  aria-expanded={isOpen}
                  className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-paper"
                >
                  {isOpen ? <EyeOff className="w-3.5 h-3.5" strokeWidth={1.5} /> : <Eye className="w-3.5 h-3.5" strokeWidth={1.5} />}
                  {isOpen ? 'ซ่อนสำนวนมาตรฐาน' : 'เทียบสำนวนภาษากฎหมาย'}
                </button>

                {isOpen && (
                  <div className="border-l-2 border-success pl-3 space-y-2 pt-1">
                    <div className="font-law text-xs text-ink leading-relaxed">
                      <strong className="font-sans text-success">ภาษากฎหมาย: </strong>
                      {d.model}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {d.sections.map((secId) => (
                        <button
                          key={secId}
                          onClick={() => onOpenSection(secId)}
                          className="min-h-[32px] rounded-md border border-hairline bg-paper px-2.5 py-0.5 text-xs font-medium text-ink"
                        >
                          อ่าน {formatSectionRef(secId)}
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

      {subTab === 'glossary' && (
        <div className="space-y-3">
          <div className="relative">
            <Search
              className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2"
              strokeWidth={1.5}
            />
            <input
              type="search"
              aria-label="ค้นคำศัพท์ภาษากฎหมาย"
              value={glossaryQuery}
              onChange={(e) => setGlossaryQuery(e.target.value)}
              placeholder="ค้นคำศัพท์ภาษากฎหมาย หรือคำภาษาพูด..."
              className="w-full rounded-lg border border-hairline bg-surface pl-9 pr-3 py-2 text-xs text-ink"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`min-h-[32px] shrink-0 px-2.5 py-1 rounded-md text-xs font-medium border ${
                  categoryFilter === cat
                    ? 'bg-ink text-paper border-ink'
                    : 'bg-surface text-ink-secondary border-hairline'
                }`}
              >
                {cat === 'ALL' ? 'ทุกหมวด' : cat}
              </button>
            ))}
          </div>

          {filteredGlossary.length === 0 ? (
            <div className="rounded-xl border border-hairline bg-surface p-6 text-center space-y-2">
              <p className="text-xs text-ink-muted">ไม่พบคำศัพท์ที่ตรงกับคำค้นหา</p>
              <button
                onClick={() => {
                  setGlossaryQuery('');
                  setCategoryFilter('ALL');
                }}
                className="min-h-[34px] rounded-lg border border-hairline bg-paper px-3 py-1.5 text-xs font-semibold text-ink"
              >
                แสดงทั้งหมด
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredGlossary.map((g) => (
                <article key={g.id} className="rounded-xl border border-hairline bg-surface p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-semibold text-accent">{g.category}</span>
                      <span className="rounded border border-hairline bg-paper px-1.5 py-0.5 text-[11px] font-medium text-ink-muted">
                        Tag: {g.course}
                      </span>
                    </div>
                    {g.sourceRef && (
                      <span className="text-[11px] text-ink-muted truncate max-w-[220px]">
                        อ้างอิง: {g.sourceRef}
                      </span>
                    )}
                  </div>

                  <h4 className="text-sm font-bold text-ink">{g.term}</h4>
                  <div className="text-xs text-ink-muted">ภาษาพูด: “{g.plainThai}”</div>

                  <p className="text-xs text-ink-secondary leading-relaxed">{g.meaning}</p>
                  <div className="font-law border-l-2 border-hairline pl-3 text-xs text-ink leading-relaxed flex items-start justify-between gap-2">
                    <span>“{g.usageExample}”</span>
                    <button
                      type="button"
                      onClick={() => copyPhrase(`ex-${g.id}`, g.usageExample)}
                      aria-label={`คัดลอกตัวอย่าง ${g.term}`}
                      className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded border border-hairline bg-paper text-ink-muted hover:text-accent shrink-0"
                    >
                      {copiedId === `ex-${g.id}` ? (
                        <Check className="w-3 h-3 text-success" strokeWidth={1.75} />
                      ) : (
                        <Copy className="w-3 h-3" strokeWidth={1.5} />
                      )}
                    </button>
                  </div>

                  {g.relatedTerms.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <span className="text-[11px] font-semibold text-ink-muted">คำที่เกี่ยวข้อง:</span>
                      {g.relatedTerms.map((rt) => (
                        <button
                          key={rt}
                          onClick={() => {
                            setCategoryFilter('ALL');
                            setGlossaryQuery(rt.split('(')[0].trim());
                          }}
                          className="min-h-[32px] px-2 py-0.5 rounded-md border border-hairline bg-paper text-[11px] font-medium text-ink hover:border-accent"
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
                          className="min-h-[32px] px-2 py-0.5 rounded-md border border-hairline bg-surface text-[11px] font-semibold text-accent"
                        >
                          {formatSectionRef(secId)}
                        </button>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
