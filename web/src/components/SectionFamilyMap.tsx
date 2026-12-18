import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Eye, EyeOff, PenTool, Search } from 'lucide-react';
import type { SectionFamily } from '../types';
import { loadSectionFamilies } from '../lib/dataLoader';
import {
  formatLawCode,
  formatSectionRef,
  getLawCodeFromSectionId,
  parseSectionSortKey
} from '../lib/lawLabels';

interface SectionFamilyMapProps {
  onOpenSection: (sectionId: string) => void;
  onPracticeSection?: (sectionId: string) => void;
}

const CODE_FILTER_PILLS = [
  { key: 'ALL', label: 'ทุกประมวลฯ' },
  { key: 'ccc', label: 'ป.พ.พ.' },
  { key: 'pc', label: 'ป.อ.' },
  { key: 'cpc', label: 'ป.วิ.พ.' },
  { key: 'ccp', label: 'ป.วิ.อ.' },
  { key: 'other', label: 'พ.ร.บ. / กฎหมายเฉพาะ' }
] as const;

const BRANCH_LABELS: Record<string, string> = {
  BAR1: 'ขาแพ่ง',
  BAR2: 'ขาอาญา',
  BAR3: 'ขาวิ.แพ่ง',
  BAR4: 'ขาวิ.อาญา'
};

export function SectionFamilyMap({ onOpenSection, onPracticeSection }: SectionFamilyMapProps) {
  const [families, setFamilies] = useState<SectionFamily[]>([]);
  const [codeFilter, setCodeFilter] = useState<string>('ALL');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>('');
  const [revealedPatterns, setRevealedPatterns] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    loadSectionFamilies()
      .then((list) => {
        setFamilies(list);
        if (list[0]) setSelectedId(list[0].id);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return families
      .filter((f) => {
        const rootCode = getLawCodeFromSectionId(f.root.sectionId);
        if (codeFilter !== 'ALL') {
          if (codeFilter === 'other') {
            if (['ccc', 'pc', 'cpc', 'ccp'].includes(rootCode)) return false;
          } else if (rootCode !== codeFilter) {
            return false;
          }
        }
        if (q) {
          const hay = [
            f.title,
            f.summary,
            formatLawCode(rootCode),
            f.courses.join(' '),
            f.root.sectionId,
            f.root.label,
            ...f.branches.flatMap((b) => [
              b.groupName,
              ...b.nodes.map((n) => `${n.sectionId} ${n.label} ${n.note}`)
            ]),
            ...(f.ruExamPatterns || []).map((p) => `${p.yearHint} ${p.question}`)
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const cA = getLawCodeFromSectionId(a.root.sectionId);
        const cB = getLawCodeFromSectionId(b.root.sectionId);
        if (cA !== cB) return cA.localeCompare(cB);
        return parseSectionSortKey(a.root.sectionId) - parseSectionSortKey(b.root.sectionId);
      });
  }, [families, codeFilter, query]);

  useEffect(() => {
    if (filtered.length === 0) return;
    if (!filtered.some((f) => f.id === selectedId)) {
      setSelectedId(filtered[0].id);
    }
  }, [filtered, selectedId]);

  const active = filtered.find((f) => f.id === selectedId) || null;

  if (loading) {
    return <div className="py-10 text-center text-xs text-ink-muted">กำลังโหลดแผนผังตระกูลมาตรา...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between border-b border-hairline pb-2.5">
        <div>
          <h3 className="text-sm font-bold text-ink">แผนผังตระกูลมาตรา & แนวข้อสอบ</h3>
          <p className="text-xs text-ink-muted">แม่บท → ลูกบท / คู่เทียบ / ข้อยกเว้น + แนวข้อสอบ ม.รามฯ</p>
        </div>
        <span className="tabular-nums text-xs font-medium text-ink-muted">
          {families.length} ตระกูล
        </span>
      </div>

      {/* Primary Filter: Code-based grouping */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search
            className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2"
            strokeWidth={1.5}
          />
          <input
            type="search"
            aria-label="ค้นหาตระกูลมาตราหรือแนวข้อสอบ"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นชื่อตระกูล เลขมาตรา หรือ Tag วิชา เช่น 1382, ลักทรัพย์, LAW1103..."
            className="w-full rounded-lg border border-hairline bg-surface pl-8 pr-2.5 py-2 text-xs text-ink"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {CODE_FILTER_PILLS.map((c) => (
            <button
              key={c.key}
              onClick={() => setCodeFilter(c.key)}
              className={`min-h-[32px] shrink-0 px-2.5 py-1 rounded-md text-xs font-semibold border ${
                codeFilter === c.key
                  ? 'bg-accent text-on-accent border-accent'
                  : 'bg-surface text-ink-secondary border-hairline'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-hairline bg-surface p-6 text-center space-y-2">
          <p className="text-xs text-ink-muted">ไม่พบตระกูลมาตราที่ตรงกับตัวกรอง</p>
          <button
            onClick={() => {
              setCodeFilter('ALL');
              setQuery('');
            }}
            className="min-h-[34px] rounded-lg border border-hairline bg-paper px-3 py-1.5 text-xs font-semibold text-ink"
          >
            แสดงทุกตระกูล
          </button>
        </div>
      ) : (
        <>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {filtered.map((fam) => (
              <button
                key={fam.id}
                onClick={() => setSelectedId(fam.id)}
                className={`min-h-[34px] shrink-0 px-3 py-1 rounded-md text-xs font-medium border transition ${
                  fam.id === active?.id
                    ? 'bg-ink text-paper border-ink'
                    : 'bg-surface text-ink-secondary border-hairline'
                }`}
              >
                {formatSectionRef(fam.root.sectionId)} · {fam.title.replace(/^ตระกูล/, '').split('(')[0].trim()}
              </button>
            ))}
          </div>

          {active && (
            <div className="rounded-xl border border-hairline bg-subtle/50 p-4 space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-accent">
                    {formatLawCode(getLawCodeFromSectionId(active.root.sectionId))} · {BRANCH_LABELS[active.branch]}
                  </span>
                  <span className="tabular-nums text-ink-muted">
                    {active.totalSections} มาตรา · {active.linkedCasesCount} คดี
                  </span>
                </div>
                <h4 className="text-sm font-bold text-ink">{active.title}</h4>
                <p className="text-xs text-ink-secondary leading-relaxed">{active.summary}</p>
                {active.courses.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1 pt-0.5">
                    <span className="text-[11px] text-ink-muted">Tag วิชา:</span>
                    {active.courses.map((c) => (
                      <span
                        key={c}
                        className="rounded border border-hairline bg-paper px-1.5 py-0.5 text-[11px] font-medium text-ink-secondary"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Visual Mind-Map (Dual Coding) */}
              <div className="rounded-xl border border-hairline bg-surface p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-ink">ผังภาพโครงสร้างตระกูลมาตรา (Dual Coding)</span>
                  <span className="tabular-nums text-[11px] text-ink-muted">
                    1 แม่บท → {active.branches.length} สายสัมพันธ์
                  </span>
                </div>

                <div className="overflow-x-auto pb-1">
                  <div className="min-w-[460px] flex flex-col items-center">
                    <button
                      type="button"
                      onClick={() => onOpenSection(active.root.sectionId)}
                      className="rounded-lg border border-accent bg-accent/10 px-3.5 py-2 text-center hover:bg-accent/15 transition"
                    >
                      <div className="text-[11px] font-semibold text-accent">{active.root.role}</div>
                      <div className="text-xs font-bold text-ink">{active.root.label}</div>
                    </button>

                    <svg
                      width="360"
                      height="26"
                      viewBox="0 0 360 26"
                      className="text-hairline"
                      aria-hidden="true"
                    >
                      <line x1="180" y1="0" x2="180" y2="13" stroke="currentColor" strokeWidth="1.25" />
                      <line x1="45" y1="13" x2="315" y2="13" stroke="currentColor" strokeWidth="1.25" />
                      <line x1="45" y1="13" x2="45" y2="26" stroke="currentColor" strokeWidth="1.25" />
                      <line x1="180" y1="13" x2="180" y2="26" stroke="currentColor" strokeWidth="1.25" />
                      <line x1="315" y1="13" x2="315" y2="26" stroke="currentColor" strokeWidth="1.25" />
                    </svg>

                    <div
                      className="grid gap-2 w-full"
                      style={{
                        gridTemplateColumns: `repeat(${Math.max(1, Math.min(3, active.branches.length))}, minmax(0, 1fr))`
                      }}
                    >
                      {active.branches.map((br) => (
                        <div
                          key={`map-${br.groupName}`}
                          className="rounded-lg border border-hairline bg-paper p-2.5 space-y-1.5"
                        >
                          <div className="text-[11px] font-semibold text-accent">{br.relation}</div>
                          <div className="text-[11px] font-bold text-ink leading-snug">
                            {br.groupName}
                          </div>
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {br.nodes.map((node) => (
                              <button
                                key={`chip-${node.sectionId}`}
                                type="button"
                                onClick={() => onOpenSection(node.sectionId)}
                                className="min-h-[32px] px-1.5 py-0.5 rounded border border-hairline bg-surface text-[11px] font-medium text-ink hover:border-accent"
                              >
                                {formatSectionRef(node.sectionId)}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Root Node */}
              <div className="rounded-xl border border-accent/30 bg-surface p-4 text-center space-y-1.5">
                <div className="text-[11px] font-semibold text-accent">{active.root.role}</div>
                <div className="text-sm font-bold text-ink">{active.root.label}</div>
                <p className="text-xs text-ink-secondary leading-relaxed">{active.root.note}</p>
                <div className="pt-1.5 flex items-center justify-center gap-2 flex-wrap">
                  <button
                    onClick={() => onOpenSection(active.root.sectionId)}
                    className="min-h-[34px] inline-flex items-center gap-1 rounded-lg border border-hairline bg-paper px-3 py-1.5 text-xs font-semibold text-ink"
                  >
                    <BookOpen className="w-3.5 h-3.5" strokeWidth={1.5} />
                    อ่านตัวบทแม่บท
                  </button>
                  {onPracticeSection && (
                    <button
                      onClick={() => onPracticeSection(active.root.sectionId)}
                      className="min-h-[34px] inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-on-accent"
                    >
                      <PenTool className="w-3.5 h-3.5" strokeWidth={1.5} />
                      ฝึกโจทย์ตระกูลนี้
                    </button>
                  )}
                </div>
              </div>

              <div className="flex justify-center" aria-hidden="true">
                <svg width="160" height="22" viewBox="0 0 160 22" className="text-hairline">
                  <line x1="80" y1="0" x2="80" y2="11" stroke="currentColor" strokeWidth="1.25" />
                  <line x1="20" y1="11" x2="140" y2="11" stroke="currentColor" strokeWidth="1.25" />
                  <line x1="20" y1="11" x2="20" y2="22" stroke="currentColor" strokeWidth="1.25" />
                  <line x1="80" y1="11" x2="80" y2="22" stroke="currentColor" strokeWidth="1.25" />
                  <line x1="140" y1="11" x2="140" y2="22" stroke="currentColor" strokeWidth="1.25" />
                </svg>
              </div>

              {/* Branch Groups */}
              <div className="space-y-3">
                {active.branches.map((br) => (
                  <div
                    key={br.groupName}
                    className="rounded-xl border border-hairline bg-surface p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-ink">{br.groupName}</span>
                      <span className="rounded bg-subtle px-2 py-0.5 text-[11px] font-semibold text-accent">
                        {br.relation}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {br.nodes.map((node) => (
                        <button
                          key={node.sectionId}
                          onClick={() => onOpenSection(node.sectionId)}
                          className="w-full text-left rounded-lg border border-hairline bg-paper px-3 py-2.5 hover:border-accent transition"
                        >
                          <div className="text-xs font-bold text-ink">{node.label}</div>
                          <div className="text-xs text-ink-secondary mt-0.5">{node.note}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Exam Trap */}
              <div className="rounded-xl border border-accent/30 bg-surface p-3.5 space-y-1">
                <div className="text-xs font-bold text-accent">จุดหลอกยอดนิยมในข้อสอบ</div>
                <p className="text-xs text-ink leading-relaxed">{active.examTrap}</p>
              </div>

              {/* RU Past Exam Patterns */}
              {active.ruExamPatterns && active.ruExamPatterns.length > 0 && (
                <div className="rounded-xl border border-hairline bg-surface p-3.5 space-y-3">
                  <div className="text-xs font-bold text-ink">
                    แนวข้อสอบ ม.รามฯ & ธงคำตอบ ({active.ruExamPatterns.length})
                  </div>
                  {active.ruExamPatterns.map((pat, idx) => {
                    const pKey = `${active.id}-${idx}`;
                    const isOpen = Boolean(revealedPatterns[pKey]);
                    return (
                      <div key={pKey} className="rounded-lg border border-hairline bg-paper p-3 space-y-2.5">
                        <div className="text-xs font-bold text-accent">{pat.yearHint}</div>
                        <p className="font-law text-sm text-ink leading-[1.9]">{pat.question}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {pat.keySections.map((secId) => (
                            <button
                              key={secId}
                              onClick={() => onOpenSection(secId)}
                              className="min-h-[32px] px-2 py-0.5 rounded-md border border-hairline bg-surface text-[11px] font-medium text-ink hover:border-accent"
                            >
                              {formatSectionRef(secId)}
                            </button>
                          ))}
                        </div>
                        <button
                          aria-expanded={isOpen}
                          onClick={() =>
                            setRevealedPatterns((p) => ({ ...p, [pKey]: !p[pKey] }))
                          }
                          className="min-h-[34px] inline-flex items-center gap-1.5 rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-paper"
                        >
                          {isOpen ? (
                            <EyeOff className="w-3.5 h-3.5" strokeWidth={1.5} />
                          ) : (
                            <Eye className="w-3.5 h-3.5" strokeWidth={1.5} />
                          )}
                          {isOpen ? 'ซ่อนธงคำตอบ' : 'ดูแนวธงคำตอบ 3 ขั้น'}
                        </button>
                        {isOpen && (
                          <div className="border-l-2 border-success pl-3 text-xs text-ink leading-relaxed space-y-1">
                            {pat.answerOutline.split(' | ').map((part, i) => (
                              <div key={i}>{part}</div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Linked Dekas */}
              {active.linkedDekas.length > 0 && (
                <div className="rounded-xl border border-hairline bg-surface p-3.5 space-y-2">
                  <div className="text-xs font-bold text-ink">
                    คำพิพากษาศาลฎีกาในตระกูลนี้ ({active.linkedDekas.length})
                  </div>
                  <div className="space-y-1.5">
                    {active.linkedDekas.map((d) => (
                      <div key={d.id} className="text-xs text-ink-secondary">
                        <span className="font-bold text-accent">ฎีกาที่ {d.dekaNo}</span> · {d.title}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
