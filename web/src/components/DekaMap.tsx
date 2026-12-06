import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, GitBranch, Scale, Search, Sparkles, Wand2 } from 'lucide-react';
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

function relationBadgeClass(rel: DekaEntry['relationType']): string {
  if (rel === 'วางหลัก') {
    return 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/40 dark:text-blue-200 dark:border-blue-700';
  }
  if (rel === 'ข้อยกเว้น') {
    return 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/40 dark:text-rose-200 dark:border-rose-700';
  }
  return 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-200 dark:border-amber-700';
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
    const list = Object.entries(bySection)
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
    return list;
  }, [bySection, codeFilter, query]);

  useEffect(() => {
    if (availableSectionNodes.length === 0) return;
    const stillValid = availableSectionNodes.some((n) => n.secId === focusSectionId);
    if (!stillValid) {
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
    return <div className="py-10 text-center text-xs text-slate-500">กำลังโหลดผังคำพิพากษาศาลฎีกา...</div>;
  }

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 to-blue-900 p-3.5 text-white shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
            <GitBranch className="w-4 h-4" />
            <span>ผังคำพิพากษาศาลฎีกาเชื่อมมาตรา</span>
          </div>
          <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold">
            {dekas.length} ฎีกา • {Object.keys(bySection).length} มาตรา
          </span>
        </div>
        <p className="mt-1 text-[11px] text-blue-100 leading-relaxed">
          ดูความเชื่อมโยงระหว่างมาตรากฎหมาย แนววินิจฉัยศาลฎีกา และมาตราพ่วงที่มักปรับบทคู่กัน
        </p>
      </div>

      {/* Mode & Source Controls */}
      <div className="space-y-2">
        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-200/70 dark:bg-slate-800 p-1">
          <button
            onClick={() => setMapMode('bySection')}
            className={`py-1.5 rounded-lg text-xs font-bold transition ${
              mapMode === 'bySection'
                ? 'bg-white dark:bg-slate-900 text-blue-900 dark:text-blue-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            ผังรายมาตรา → ฎีกา
          </button>
          <button
            onClick={() => setMapMode('byDeka')}
            className={`py-1.5 rounded-lg text-xs font-bold transition ${
              mapMode === 'byDeka'
                ? 'bg-white dark:bg-slate-900 text-blue-900 dark:text-blue-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            ผังรายฎีกา → มาตรา ({filteredDekas.length})
          </button>
        </div>

        {/* Search + Source Filter */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นเลขฎีกา หรือมาตรา เช่น 1382, 5055..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 pl-8 pr-2.5 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <select
            value={codeFilter}
            onChange={(e) => setCodeFilter(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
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
            { key: 'landmark', label: 'ฎีกาแม่บท (ออกสอบบ่อย)' },
            { key: 'archive', label: 'อ้างอิงในคลังคดีจริง' }
          ].map((s) => (
            <button
              key={s.key}
              onClick={() => setSourceFilter(s.key as 'ALL' | 'archive' | 'landmark')}
              className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                sourceFilter === s.key
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* MODE 1: Interactive Section -> Deka -> Co-Sections Flow */}
      {mapMode === 'bySection' && (
        <div className="space-y-4">
          {/* Quick-picker pills of sections with Dekas */}
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {availableSectionNodes.slice(0, 25).map((node) => (
              <button
                key={node.secId}
                onClick={() => setFocusSectionId(node.secId)}
                className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                  focusSectionId === node.secId
                    ? 'bg-blue-900 text-white border-blue-900 shadow-xs'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                {formatSectionLabel(node.secId)} ({node.dekaCount})
              </button>
            ))}
          </div>

          {!activeCluster ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6 text-center text-xs text-slate-500">
              ไม่พบผังฎีกาที่ตรงกับตัวกรองนี้
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-100/70 dark:bg-slate-900/60 p-4">
              {/* LEVEL 1: Root Section Node */}
              <div className="mx-auto max-w-sm rounded-2xl bg-blue-900 text-white p-3.5 shadow-md text-center">
                <div className="text-[11px] font-semibold text-amber-300 uppercase tracking-wider">
                  มาตราตั้งต้น (Root Section)
                </div>
                <div className="mt-0.5 text-base font-bold">{formatSectionLabel(focusSectionId)}</div>
                <div className="mt-2 flex items-center justify-center gap-2 flex-wrap">
                  <button
                    onClick={() => onOpenSection(focusSectionId)}
                    className="inline-flex items-center gap-1 rounded-lg bg-white/15 hover:bg-white/25 px-3 py-1 text-[11px] font-semibold text-white transition"
                  >
                    <Scale className="w-3.5 h-3.5" />
                    เปิดอ่านตัวบทเต็ม
                  </button>
                  {onPracticeSection && (
                    <button
                      onClick={() => onPracticeSection(focusSectionId)}
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-400 hover:bg-amber-300 px-3 py-1 text-[11px] font-bold text-slate-900 transition"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      สร้างโจทย์จากมาตรานี้
                    </button>
                  )}
                </div>
              </div>

              {/* SVG Connector Root -> Dekas */}
              <div className="flex justify-center">
                <svg width="160" height="28" viewBox="0 0 160 28" className="text-blue-400 dark:text-blue-600">
                  <line x1="80" y1="0" x2="80" y2="14" stroke="currentColor" strokeWidth="2" />
                  <line x1="20" y1="14" x2="140" y2="14" stroke="currentColor" strokeWidth="2" />
                  <line x1="20" y1="14" x2="20" y2="28" stroke="currentColor" strokeWidth="2" />
                  <line x1="80" y1="14" x2="80" y2="28" stroke="currentColor" strokeWidth="2" />
                  <line x1="140" y1="14" x2="140" y2="28" stroke="currentColor" strokeWidth="2" />
                </svg>
              </div>

              {/* LEVEL 2: Deka Nodes */}
              <div className="space-y-2.5">
                {activeDekas.length === 0 ? (
                  <div className="rounded-xl bg-white dark:bg-slate-800 p-4 text-center text-xs text-slate-500">
                    ไม่มีฎีกาในตัวกรองแหล่งข้อมูลที่เลือก
                  </div>
                ) : (
                  activeDekas.map((d) => (
                    <div
                      key={d.id}
                      className="rounded-2xl border-2 border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-800 p-3.5 shadow-xs space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded-lg bg-slate-900 dark:bg-blue-950 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                            ฎีกาที่ {d.dekaNo}
                          </span>
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${relationBadgeClass(
                              d.relationType
                            )}`}
                          >
                            {d.relationType}
                          </span>
                        </div>
                        <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                          {d.source === 'archive'
                            ? `อ้างอิงในคลังคดี ${d.citationCount} ครั้ง`
                            : d.source === 'both'
                              ? `ฎีกาแม่บท • คลังคดี ${d.citationCount} ครั้ง`
                              : 'ฎีกาแม่บท'}
                        </span>
                      </div>

                      <h4 className="text-xs font-bold text-slate-900 dark:text-white">{d.title}</h4>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                        {d.holding}
                      </p>

                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {d.sections.map((secId) => (
                          <button
                            key={secId}
                            onClick={() => onOpenSection(secId)}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                              secId === focusSectionId
                                ? 'bg-blue-900 text-white border-blue-900'
                                : 'bg-indigo-50 dark:bg-indigo-900/40 text-indigo-800 dark:text-indigo-200 border-indigo-200 dark:border-indigo-700'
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

              {/* LEVEL 3: Co-Cited Sections */}
              {activeCluster.coSections.length > 0 && (
                <>
                  <div className="flex justify-center py-1 text-amber-500">
                    <ArrowDown className="w-5 h-5" />
                  </div>
                  <div className="rounded-2xl border border-amber-300 dark:border-amber-700 bg-amber-50/80 dark:bg-amber-950/30 p-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900 dark:text-amber-300 mb-2">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>มาตราพ่วงที่ศาลมักปรับบทคู่กัน (แตะเพื่อสลับผัง)</span>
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
                            className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 text-xs font-bold text-amber-900 dark:text-amber-200 hover:bg-amber-100 transition"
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

      {/* MODE 2: Deka List -> Visual Flow Card */}
      {mapMode === 'byDeka' && (
        <div className="space-y-2.5">
          {filteredDekas.slice(0, 40).map((d) => {
            const isOpen = expandedDekaId === d.id;
            return (
              <div
                key={d.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden"
              >
                <button
                  onClick={() => setExpandedDekaId(isOpen ? null : d.id)}
                  className="w-full p-3.5 text-left space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-lg bg-blue-900 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                        ฎีกาที่ {d.dekaNo}
                      </span>
                      <span
                        className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${relationBadgeClass(
                          d.relationType
                        )}`}
                      >
                        {d.relationType}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400">
                      {d.sections.length} มาตรา
                    </span>
                  </div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">{d.title}</div>
                </button>

                {isOpen && (
                  <div className="border-t border-slate-100 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 p-3.5 space-y-2">
                    <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 text-xs">
                      <div className="text-[10px] font-bold text-slate-500">ประเด็น:</div>
                      <div className="text-slate-800 dark:text-slate-200 mt-0.5">{d.issue}</div>
                    </div>
                    <div className="flex justify-center text-blue-500">
                      <ArrowDown className="w-4 h-4" />
                    </div>
                    <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 p-2.5">
                      <div className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 mb-1.5">
                        มาตราที่ปรับบทในฎีกานี้:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {d.sections.map((secId) => (
                          <button
                            key={secId}
                            onClick={() => onOpenSection(secId)}
                            className="px-2 py-1 rounded-lg bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-700 text-[11px] font-bold text-indigo-800 dark:text-indigo-200"
                          >
                            {formatSectionLabel(secId)}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex justify-center text-emerald-500">
                      <ArrowDown className="w-4 h-4" />
                    </div>
                    <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 p-2.5 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                      <div className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 mb-0.5">
                        แนววินิจฉัย:
                      </div>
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
