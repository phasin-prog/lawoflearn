import { useEffect, useMemo, useState } from 'react';
import { BookOpen, PenTool, Search } from 'lucide-react';
import type { SectionFamily } from '../types';
import { loadSectionFamilies } from '../lib/dataLoader';

interface SectionFamilyMapProps {
  onOpenSection: (sectionId: string) => void;
  onPracticeSection?: (sectionId: string) => void;
}

const BRANCH_LABELS: Record<string, string> = {
  ALL: 'ทุกขา',
  BAR1: 'ขาแพ่ง',
  BAR2: 'ขาอาญา',
  BAR3: 'ขาวิ.แพ่ง',
  BAR4: 'ขาวิ.อาญา'
};

export function SectionFamilyMap({ onOpenSection, onPracticeSection }: SectionFamilyMapProps) {
  const [families, setFamilies] = useState<SectionFamily[]>([]);
  const [branchFilter, setBranchFilter] = useState<string>('ALL');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>('');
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
    return families.filter((f) => {
      if (branchFilter !== 'ALL' && f.branch !== branchFilter) return false;
      if (q) {
        const hay = [
          f.title,
          f.summary,
          f.root.sectionId,
          f.root.label,
          ...f.branches.flatMap((b) => [b.groupName, ...b.nodes.map((n) => `${n.sectionId} ${n.label} ${n.note}`)])
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [families, branchFilter, query]);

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
          <h3 className="text-sm font-bold text-ink">แผนผังตระกูลมาตรา (Concept Trees)</h3>
          <p className="text-xs text-ink-muted">แม่บท → ลูกบท / คู่เทียบ / ข้อยกเว้น / ข้ามประมวล</p>
        </div>
        <span className="tabular-nums text-xs font-medium text-ink-muted">
          {families.length} ตระกูล
        </span>
      </div>

      {/* Filters */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search
            className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2"
            strokeWidth={1.5}
          />
          <input
            type="search"
            aria-label="ค้นหาตระกูลมาตรา"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นชื่อตระกูล หรือเลขมาตรา เช่น 1382, 334, ล้มละลาย..."
            className="w-full rounded-lg border border-hairline bg-surface pl-8 pr-2.5 py-2 text-xs text-ink"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {(['ALL', 'BAR1', 'BAR2', 'BAR3', 'BAR4'] as const).map((b) => (
            <button
              key={b}
              onClick={() => setBranchFilter(b)}
              className={`min-h-[32px] shrink-0 px-2.5 py-1 rounded-md text-xs font-semibold border ${
                branchFilter === b
                  ? 'bg-accent text-white border-accent'
                  : 'bg-surface text-ink-secondary border-hairline'
              }`}
            >
              {BRANCH_LABELS[b]}
            </button>
          ))}
        </div>
      </div>

      {/* Horizontal Family Picker */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-hairline bg-surface p-6 text-center space-y-2">
          <p className="text-xs text-ink-muted">ไม่พบตระกูลมาตราที่ตรงกับคำค้นหา</p>
          <button
            onClick={() => {
              setBranchFilter('ALL');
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
                {fam.title.replace(/^ตระกูล/, '').split('(')[0].trim()}
              </button>
            ))}
          </div>

          {active && (
            <div className="rounded-xl border border-hairline bg-subtle/50 p-4 space-y-4">
              {/* Family Overview */}
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-accent">
                    {BRANCH_LABELS[active.branch]} · {active.courses.join(' · ')}
                  </span>
                  <span className="tabular-nums text-ink-muted">
                    {active.totalSections} มาตรา · {active.linkedCasesCount} คดี
                  </span>
                </div>
                <h4 className="text-sm font-bold text-ink">{active.title}</h4>
                <p className="text-xs text-ink-secondary leading-relaxed">{active.summary}</p>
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
                      className="min-h-[34px] inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <PenTool className="w-3.5 h-3.5" strokeWidth={1.5} />
                      ฝึกโจทย์ตระกูลนี้
                    </button>
                  )}
                </div>
              </div>

              {/* Hairline Connector */}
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

              {/* Exam Trap Callout */}
              <div className="rounded-xl border border-accent/30 bg-surface p-3.5 space-y-1">
                <div className="text-xs font-bold text-accent">จุดหลอกยอดนิยมในข้อสอบ</div>
                <p className="text-xs text-ink leading-relaxed">{active.examTrap}</p>
              </div>

              {/* Linked Dekas */}
              {active.linkedDekas.length > 0 && (
                <div className="rounded-xl border border-hairline bg-surface p-3.5 space-y-2">
                  <div className="text-xs font-bold text-ink">
                    คำพิพากษาศาลฎีกาในตระกูลนี้ ({active.linkedDekas.length})
                  </div>
                  <div className="space-y-1.5">
                    {active.linkedDekas.map((d) => (
                      <div key={d.id} className="text-xs text-ink-secondary">
                        <span className="font-bold text-accent">ฎีกาที่ {d.dekaNo}</span> — {d.title}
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
