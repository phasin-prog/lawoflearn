import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, BookOpen, PenTool, Search } from 'lucide-react';
import type { DekaEntry, SectionDekaCluster } from '../types';
import { loadDekasBySection, loadDekasIndex } from '../lib/dataLoader';

interface DekaMapProps {
  selectedCode: string;
  onOpenSection: (sectionId: string) => void;
  onPracticeSection?: (sectionId: string) => void;
}

const CODE_LABEL: Record<string, string> = {
  ccc: 'ป.พ.พ.',
  pc: 'ป.อ.',
  cpc: 'ป.วิ.พ.',
  ccp: 'ป.วิ.อ.'
};

function formatSectionLabel(sectionId: string): string {
  const [code, sec] = sectionId.split('-');
  return `${CODE_LABEL[code] || code.toUpperCase()} ม.${sec}`;
}

export function DekaMap({ selectedCode, onOpenSection, onPracticeSection }: DekaMapProps) {
  const [dekas, setDekas] = useState<DekaEntry[]>([]);
  const [bySection, setBySection] = useState<Record<string, SectionDekaCluster>>({});
  const [mapMode, setMapMode] = useState<'bySection' | 'byDeka'>('bySection');
  const [codeFilter, setCodeFilter] = useState<string>(selectedCode || 'ALL');
  const [sourceFilter, setSourceFilter] = useState<'ALL' | 'archive' | 'landmark'>('ALL');
  const [query, setQuery] = useState('');
  const [focusSectionId, setFocusSectionId] = useState<string>('ccc-1382');
  const [expandedDekaId, setExpandedDekaId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setCodeFilter(selectedCode || 'ALL');
  }, [selectedCode]);

  useEffect(() => {
    setLoading(true);
    Promise.all([loadDekasIndex(), loadDekasBySection()])
      .then(([list, map]) => {
        setDekas(list);
        setBySection(map);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const dekaById = useMemo(() => {
    const m = new Map<string, DekaEntry>();
    for (const d of dekas) m.set(d.id, d);
    return m;
  }, [dekas]);

  const filteredDekas = useMemo(() => {
    const q = query.trim().toLowerCase();
    return dekas.filter((d) => {
      if (codeFilter !== 'ALL' && !d.sections.some((s) => s.startsWith(`${codeFilter}-`))) {
        return false;
      }
      if (sourceFilter === 'archive' && d.source === 'landmark') return false;
      if (sourceFilter === 'landmark' && d.source === 'archive') return false;
      if (q) {
        const hay = `${d.dekaNo} ${d.dekaNoThai} ${d.title} ${d.issue} ${d.holding} ${d.sections.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [dekas, codeFilter, sourceFilter, query]);

  const availableSectionNodes = useMemo(() => {
    return Object.entries(bySection)
      .filter(([secId]) => codeFilter === 'ALL' || secId.startsWith(`${codeFilter}-`))
      .filter(([secId]) => {
        if (!query.trim()) return true;
        const q = query.trim().toLowerCase();
        return secId.toLowerCase().includes(q) || formatSectionLabel(secId).toLowerCase().includes(q);
      })
      .map(([secId, cluster]) => ({
        secId,
        dekaCount: cluster.dekaIds.length,
        coCount: cluster.coSections.length
      }))
      .sort((a, b) => b.dekaCount - a.dekaCount);
  }, [bySection, codeFilter, query]);

  useEffect(() => {
    if (availableSectionNodes.length === 0) return;
    if (!availableSectionNodes.some((n) => n.secId === focusSectionId)) {
      setFocusSectionId(availableSectionNodes[0].secId);
    }
  }, [availableSectionNodes, focusSectionId]);

  const activeCluster = bySection[focusSectionId];
  const activeDekas = useMemo(() => {
    if (!activeCluster) return [];
    return activeCluster.dekaIds
      .map((id) => dekaById.get(id))
      .filter((d): d is DekaEntry => Boolean(d))
      .filter((d) => {
        if (sourceFilter === 'archive' && d.source === 'landmark') return false;
        if (sourceFilter === 'landmark' && d.source === 'archive') return false;
        return true;
      });
  }, [activeCluster, dekaById, sourceFilter]);

  if (loading) {
    return <div className="py-10 text-center text-xs text-[#71717A]">กำลังโหลดผังคำพิพากษาศาลฎีกา...</div>;
  }

  return (
    <div className="space-y-4">
      {/* Editorial Header */}
      <div className="flex items-baseline justify-between border-b border-[#E6E3DC] dark:border-[#2A2A2F] pb-2.5">
        <div>
          <h3 className="text-sm font-bold text-[#18181B] dark:text-[#F4F4F5]">
            ผังคำพิพากษาศาลฎีกาเชื่อมมาตรา
          </h3>
          <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
            มาตราตั้งต้น → แนวฎีกา → มาตราพ่วง
          </p>
        </div>
        <span className="text-[11px] font-medium text-[#71717A] dark:text-[#A1A1AA]">
          {dekas.length} ฎีกา
        </span>
      </div>

      {/* Mode & Filters */}
      <div className="space-y-2.5">
        <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[#F3F1EC] dark:bg-[#222226] p-1">
          <button
            onClick={() => setMapMode('bySection')}
            className={`py-1.5 rounded-md text-xs font-semibold transition ${
              mapMode === 'bySection'
                ? 'bg-white dark:bg-[#18181B] text-[#18181B] dark:text-[#F4F4F5]'
                : 'text-[#71717A] dark:text-[#A1A1AA]'
            }`}
          >
            ผังรายมาตรา
          </button>
          <button
            onClick={() => setMapMode('byDeka')}
            className={`py-1.5 rounded-md text-xs font-semibold transition ${
              mapMode === 'byDeka'
                ? 'bg-white dark:bg-[#18181B] text-[#18181B] dark:text-[#F4F4F5]'
                : 'text-[#71717A] dark:text-[#A1A1AA]'
            }`}
          >
            ผังรายฎีกา ({filteredDekas.length})
          </button>
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-2.5 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นเลขฎีกา หรือมาตรา เช่น 1382..."
              className="w-full rounded-lg border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] pl-8 pr-2.5 py-2 text-xs text-[#18181B] dark:text-[#F4F4F5] focus:outline-none focus:border-[#8B1E24]"
            />
          </div>
          <select
            value={codeFilter}
            onChange={(e) => setCodeFilter(e.target.value)}
            className="rounded-lg border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] px-2.5 py-2 text-xs font-medium text-[#18181B] dark:text-[#F4F4F5]"
          >
            <option value="ALL">ทุกประมวล</option>
            <option value="ccc">ป.พ.พ.</option>
            <option value="pc">ป.อ.</option>
            <option value="cpc">ป.วิ.พ.</option>
            <option value="ccp">ป.วิ.อ.</option>
          </select>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {[
            { key: 'ALL', label: 'ทั้งหมด' },
            { key: 'landmark', label: 'ฎีกาแม่บท' },
            { key: 'archive', label: 'จากคลังคดีจริง' }
          ].map((s) => (
            <button
              key={s.key}
              onClick={() => setSourceFilter(s.key as 'ALL' | 'archive' | 'landmark')}
              className={`shrink-0 px-2.5 py-1 rounded-md text-[11px] font-semibold border ${
                sourceFilter === s.key
                  ? 'bg-[#8B1E24] text-white border-[#8B1E24]'
                  : 'bg-white dark:bg-[#18181B] text-[#52525B] dark:text-[#A1A1AA] border-[#E6E3DC] dark:border-[#2A2A2F]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* MODE 1: Section -> Deka -> Co-Sections */}
      {mapMode === 'bySection' && (
        <div className="space-y-4">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {availableSectionNodes.slice(0, 25).map((node) => (
              <button
                key={node.secId}
                onClick={() => setFocusSectionId(node.secId)}
                className={`shrink-0 px-2.5 py-1 rounded-md text-xs font-semibold border transition ${
                  focusSectionId === node.secId
                    ? 'bg-[#18181B] text-white border-[#18181B] dark:bg-[#F4F4F5] dark:text-[#111113]'
                    : 'bg-white dark:bg-[#18181B] text-[#52525B] dark:text-[#A1A1AA] border-[#E6E3DC] dark:border-[#2A2A2F]'
                }`}
              >
                {formatSectionLabel(node.secId)} ({node.dekaCount})
              </button>
            ))}
          </div>

          {!activeCluster ? (
            <div className="rounded-xl border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] p-6 text-center text-xs text-[#71717A]">
              ไม่พบผังฎีกาที่ตรงกับตัวกรองนี้
            </div>
          ) : (
            <div className="rounded-xl border border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#F3F1EC]/50 dark:bg-[#18181B]/50 p-4">
              {/* Root Node */}
              <div className="mx-auto max-w-sm rounded-xl border border-[#8B1E24]/30 dark:border-[#E06C75]/30 bg-white dark:bg-[#18181B] p-4 text-center">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">
                  มาตราตั้งต้น
                </div>
                <div className="mt-0.5 text-base font-bold text-[#18181B] dark:text-[#F4F4F5]">
                  {formatSectionLabel(focusSectionId)}
                </div>
                <div className="mt-2.5 flex items-center justify-center gap-2 flex-wrap">
                  <button
                    onClick={() => onOpenSection(focusSectionId)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5] dark:bg-[#222226] px-3 py-1.5 text-[11px] font-semibold text-[#18181B] dark:text-[#F4F4F5]"
                  >
                    <BookOpen className="w-3.5 h-3.5" strokeWidth={1.5} />
                    อ่านตัวบท
                  </button>
                  {onPracticeSection && (
                    <button
                      onClick={() => onPracticeSection(focusSectionId)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#8B1E24] px-3 py-1.5 text-[11px] font-semibold text-white"
                    >
                      <PenTool className="w-3.5 h-3.5" strokeWidth={1.5} />
                      สร้างโจทย์จากมาตรานี้
                    </button>
                  )}
                </div>
              </div>

              {/* Hairline SVG Connector */}
              <div className="flex justify-center">
                <svg width="160" height="24" viewBox="0 0 160 24" className="text-[#D4D0C8] dark:text-[#3F3F46]">
                  <line x1="80" y1="0" x2="80" y2="12" stroke="currentColor" strokeWidth="1.25" />
                  <line x1="20" y1="12" x2="140" y2="12" stroke="currentColor" strokeWidth="1.25" />
                  <line x1="20" y1="12" x2="20" y2="24" stroke="currentColor" strokeWidth="1.25" />
                  <line x1="80" y1="12" x2="80" y2="24" stroke="currentColor" strokeWidth="1.25" />
                  <line x1="140" y1="12" x2="140" y2="24" stroke="currentColor" strokeWidth="1.25" />
                </svg>
              </div>

              {/* Level 2: Deka Nodes */}
              <div className="space-y-2.5">
                {activeDekas.length === 0 ? (
                  <div className="rounded-xl border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] p-4 text-center text-xs text-[#71717A]">
                    ไม่มีฎีกาในตัวกรองที่เลือก
                  </div>
                ) : (
                  activeDekas.map((d) => (
                    <div
                      key={d.id}
                      className="rounded-xl border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#8B1E24] dark:text-[#E06C75]">
                            ฎีกาที่ {d.dekaNo}
                          </span>
                          <span className="rounded bg-[#F3F1EC] dark:bg-[#222226] px-1.5 py-0.5 text-[10px] font-semibold text-[#52525B] dark:text-[#A1A1AA]">
                            {d.relationType}
                          </span>
                        </div>
                        <span className="text-[10px] text-[#71717A]">
                          {d.source === 'archive' ? `คลังคดี ${d.citationCount} ครั้ง` : 'ฎีกาแม่บท'}
                        </span>
                      </div>

                      <h4 className="text-xs font-bold text-[#18181B] dark:text-[#F4F4F5]">{d.title}</h4>
                      <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                        {d.holding}
                      </p>

                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {d.sections.map((secId) => (
                          <button
                            key={secId}
                            onClick={() => onOpenSection(secId)}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                              secId === focusSectionId
                                ? 'bg-[#18181B] text-white border-[#18181B] dark:bg-[#F4F4F5] dark:text-[#111113]'
                                : 'bg-[#FAF9F5] dark:bg-[#222226] border-[#E6E3DC] dark:border-[#2A2A2F] text-[#52525B] dark:text-[#A1A1AA]'
                            }`}
                          >
                            {formatSectionLabel(secId)}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Level 3: Co-Cited Sections */}
              {activeCluster.coSections.length > 0 && (
                <>
                  <div className="flex justify-center py-1.5 text-[#71717A]">
                    <ArrowDown className="w-4 h-4" strokeWidth={1.5} />
                  </div>
                  <div className="rounded-xl border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] p-3.5">
                    <div className="text-[11px] font-semibold text-[#52525B] dark:text-[#A1A1AA] mb-2">
                      มาตราพ่วงที่ปรับบทคู่กัน (แตะเพื่อสลับผัง)
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeCluster.coSections.map((secId) => {
                        const hasOwnMap = Boolean(bySection[secId]);
                        return (
                          <button
                            key={secId}
                            onClick={() =>
                              hasOwnMap ? setFocusSectionId(secId) : onOpenSection(secId)
                            }
                            className="px-2.5 py-1 rounded-md border border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5] dark:bg-[#222226] text-xs font-medium text-[#18181B] dark:text-[#F4F4F5] hover:border-[#8B1E24]"
                          >
                            {formatSectionLabel(secId)}
                            {hasOwnMap && ` (${bySection[secId].dekaIds.length})`}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* MODE 2: Deka List */}
      {mapMode === 'byDeka' && (
        <div className="rounded-xl border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] divide-y divide-[#E6E3DC] dark:divide-[#2A2A2F]">
          {filteredDekas.slice(0, 40).map((d) => {
            const isOpen = expandedDekaId === d.id;
            return (
              <div key={d.id}>
                <button
                  onClick={() => setExpandedDekaId(isOpen ? null : d.id)}
                  className="w-full px-4 py-3 text-left space-y-1 hover:bg-[#FAF9F5] dark:hover:bg-[#222226]"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#8B1E24] dark:text-[#E06C75]">
                        ฎีกาที่ {d.dekaNo}
                      </span>
                      <span className="text-[#71717A]">{d.relationType}</span>
                    </div>
                    <span className="text-[#71717A]">{d.sections.length} มาตรา</span>
                  </div>
                  <div className="text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                    {d.title}
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5]/70 dark:bg-[#111113]/50 px-4 py-3 space-y-2.5">
                    <div className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
                      <strong className="text-[#18181B] dark:text-[#F4F4F5]">ประเด็น: </strong>
                      {d.issue}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {d.sections.map((secId) => (
                        <button
                          key={secId}
                          onClick={() => onOpenSection(secId)}
                          className="px-2 py-0.5 rounded-md border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] text-[11px] font-medium text-[#18181B] dark:text-[#F4F4F5] hover:border-[#8B1E24]"
                        >
                          {formatSectionLabel(secId)}
                        </button>
                      ))}
                    </div>
                    <div className="border-l-2 border-[#8B1E24] dark:border-[#E06C75] pl-3 text-xs text-[#18181B] dark:text-[#F4F4F5] leading-relaxed">
                      {d.holding}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
