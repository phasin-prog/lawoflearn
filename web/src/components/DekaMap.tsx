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
  ccp: 'ป.วิ.อ.',
  constitution: 'รธน.',
  court: 'พระธรรมนูญศาลฯ',
  district: 'พ.ร.บ.ศาลแขวงฯ',
  bankruptcy: 'พ.ร.บ.ล้มละลาย',
  labor: 'แรงงาน',
  consumer: 'ผู้บริโภค',
  computer: 'พ.ร.บ.คอมพิวเตอร์'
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
    return <div className="py-10 text-center text-xs text-ink-muted">กำลังโหลดผังคำพิพากษาศาลฎีกา...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between border-b border-hairline pb-2.5">
        <div>
          <h3 className="text-sm font-bold text-ink">ผังคำพิพากษาศาลฎีกาเชื่อมมาตรา</h3>
          <p className="text-xs text-ink-muted">มาตราตั้งต้น → แนวฎีกา → มาตราพ่วง</p>
        </div>
        <span className="tabular-nums text-xs font-medium text-ink-muted">{dekas.length} ฎีกา</span>
      </div>

      <div className="space-y-2.5">
        <div role="tablist" aria-label="มุมมองผังฎีกา" className="grid grid-cols-2 gap-1.5 rounded-lg bg-subtle p-1">
          <button
            role="tab"
            aria-selected={mapMode === 'bySection'}
            onClick={() => setMapMode('bySection')}
            className={`min-h-[34px] py-1.5 rounded-md text-xs font-semibold transition ${
              mapMode === 'bySection' ? 'bg-surface text-ink' : 'text-ink-muted'
            }`}
          >
            ผังรายมาตรา
          </button>
          <button
            role="tab"
            aria-selected={mapMode === 'byDeka'}
            onClick={() => setMapMode('byDeka')}
            className={`min-h-[34px] py-1.5 rounded-md text-xs font-semibold transition ${
              mapMode === 'byDeka' ? 'bg-surface text-ink' : 'text-ink-muted'
            }`}
          >
            ผังรายฎีกา ({filteredDekas.length})
          </button>
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search
              className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2"
              strokeWidth={1.5}
            />
            <input
              type="search"
              aria-label="ค้นหาเลขฎีกาหรือมาตรา"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นเลขฎีกา หรือมาตรา เช่น 1382..."
              className="w-full rounded-lg border border-hairline bg-surface pl-8 pr-2.5 py-2 text-xs text-ink"
            />
          </div>
          <select
            aria-label="เลือกประมวลกฎหมาย"
            value={codeFilter}
            onChange={(e) => setCodeFilter(e.target.value)}
            className="rounded-lg border border-hairline bg-surface px-2.5 py-2 text-xs font-medium text-ink"
          >
            <option value="ALL">ทุกประมวล / พ.ร.บ.</option>
            <option value="ccc">ป.พ.พ.</option>
            <option value="pc">ป.อ.</option>
            <option value="cpc">ป.วิ.พ.</option>
            <option value="ccp">ป.วิ.อ.</option>
            <option value="court">พระธรรมนูญศาลฯ</option>
            <option value="district">พ.ร.บ.ศาลแขวงฯ</option>
            <option value="bankruptcy">พ.ร.บ.ล้มละลาย</option>
            <option value="labor">กฎหมายแรงงาน</option>
            <option value="consumer">คุ้มครองผู้บริโภค</option>
            <option value="computer">พ.ร.บ.คอมพิวเตอร์</option>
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
              className={`min-h-[32px] shrink-0 px-2.5 py-1 rounded-md text-xs font-semibold border ${
                sourceFilter === s.key
                  ? 'bg-accent text-white border-accent'
                  : 'bg-surface text-ink-secondary border-hairline'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {mapMode === 'bySection' && (
        <div className="space-y-4">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {availableSectionNodes.slice(0, 25).map((node) => (
              <button
                key={node.secId}
                onClick={() => setFocusSectionId(node.secId)}
                className={`min-h-[34px] shrink-0 px-2.5 py-1 rounded-md text-xs font-semibold border transition ${
                  focusSectionId === node.secId
                    ? 'bg-ink text-paper border-ink'
                    : 'bg-surface text-ink-secondary border-hairline'
                }`}
              >
                {formatSectionLabel(node.secId)} ({node.dekaCount})
              </button>
            ))}
          </div>

          {!activeCluster ? (
            <div className="rounded-xl border border-hairline bg-surface p-6 text-center text-xs text-ink-muted">
              ไม่พบผังฎีกาที่ตรงกับตัวกรองนี้
            </div>
          ) : (
            <div className="rounded-xl border border-hairline bg-subtle/50 p-4">
              <div className="mx-auto max-w-sm rounded-xl border border-accent/30 bg-surface p-4 text-center">
                <div className="text-[11px] font-semibold text-ink-muted">มาตราตั้งต้น</div>
                <div className="mt-0.5 text-base font-bold text-ink">
                  {formatSectionLabel(focusSectionId)}
                </div>
                <div className="mt-2.5 flex items-center justify-center gap-2 flex-wrap">
                  <button
                    onClick={() => onOpenSection(focusSectionId)}
                    className="min-h-[34px] inline-flex items-center gap-1 rounded-lg border border-hairline bg-paper px-3 py-1.5 text-xs font-semibold text-ink"
                  >
                    <BookOpen className="w-3.5 h-3.5" strokeWidth={1.5} />
                    อ่านตัวบท
                  </button>
                  {onPracticeSection && (
                    <button
                      onClick={() => onPracticeSection(focusSectionId)}
                      className="min-h-[34px] inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <PenTool className="w-3.5 h-3.5" strokeWidth={1.5} />
                      สร้างโจทย์จากมาตรานี้
                    </button>
                  )}
                </div>
              </div>

              <div className="flex justify-center" aria-hidden="true">
                <svg width="160" height="24" viewBox="0 0 160 24" className="text-hairline">
                  <line x1="80" y1="0" x2="80" y2="12" stroke="currentColor" strokeWidth="1.25" />
                  <line x1="20" y1="12" x2="140" y2="12" stroke="currentColor" strokeWidth="1.25" />
                  <line x1="20" y1="12" x2="20" y2="24" stroke="currentColor" strokeWidth="1.25" />
                  <line x1="80" y1="12" x2="80" y2="24" stroke="currentColor" strokeWidth="1.25" />
                  <line x1="140" y1="12" x2="140" y2="24" stroke="currentColor" strokeWidth="1.25" />
                </svg>
              </div>

              <div className="space-y-2.5">
                {activeDekas.length === 0 ? (
                  <div className="rounded-xl border border-hairline bg-surface p-4 text-center text-xs text-ink-muted">
                    ไม่มีฎีกาในตัวกรองที่เลือก
                  </div>
                ) : (
                  activeDekas.map((d) => (
                    <div
                      key={d.id}
                      className="rounded-xl border border-hairline bg-surface p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-accent">ฎีกาที่ {d.dekaNo}</span>
                          <span className="rounded bg-subtle px-2 py-0.5 text-[11px] font-semibold text-ink-secondary">
                            {d.relationType}
                          </span>
                        </div>
                        <span className="text-[11px] text-ink-muted">
                          {d.source === 'archive' ? `คลังคดี ${d.citationCount} ครั้ง` : 'ฎีกาแม่บท'}
                        </span>
                      </div>

                      <h4 className="text-xs font-bold text-ink">{d.title}</h4>
                      <p className="text-xs text-ink-secondary leading-relaxed">{d.holding}</p>

                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {d.sections.map((secId) => (
                          <button
                            key={secId}
                            onClick={() => onOpenSection(secId)}
                            className={`min-h-[30px] px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                              secId === focusSectionId
                                ? 'bg-ink text-paper border-ink'
                                : 'bg-paper border-hairline text-ink-secondary'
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

              {activeCluster.coSections.length > 0 && (
                <>
                  <div className="flex justify-center py-1.5 text-ink-muted" aria-hidden="true">
                    <ArrowDown className="w-4 h-4" strokeWidth={1.5} />
                  </div>
                  <div className="rounded-xl border border-hairline bg-surface p-3.5">
                    <div className="text-xs font-semibold text-ink-secondary mb-2">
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
                            className="min-h-[32px] px-2.5 py-1 rounded-md border border-hairline bg-paper text-xs font-medium text-ink hover:border-accent"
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

      {mapMode === 'byDeka' && (
        <div className="rounded-xl border border-hairline bg-surface divide-y divide-hairline">
          {filteredDekas.length === 0 ? (
            <div className="p-6 text-center text-xs text-ink-muted">
              ไม่พบฎีกาที่ตรงกับคำค้นหา
            </div>
          ) : (
            filteredDekas.slice(0, 40).map((d) => {
              const isOpen = expandedDekaId === d.id;
              return (
                <div key={d.id}>
                  <button
                    aria-expanded={isOpen}
                    onClick={() => setExpandedDekaId(isOpen ? null : d.id)}
                    className="w-full px-4 py-3 text-left space-y-1 hover:bg-paper"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-accent">ฎีกาที่ {d.dekaNo}</span>
                        <span className="text-ink-muted">{d.relationType}</span>
                      </div>
                      <span className="tabular-nums text-xs text-ink-muted">
                        {d.sections.length} มาตรา
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-ink">{d.title}</div>
                  </button>

                  {isOpen && (
                    <div className="border-t border-hairline bg-paper/70 px-4 py-3 space-y-2.5">
                      <div className="text-xs text-ink-secondary">
                        <strong className="text-ink">ประเด็น: </strong>
                        {d.issue}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {d.sections.map((secId) => (
                          <button
                            key={secId}
                            onClick={() => onOpenSection(secId)}
                            className="min-h-[32px] px-2.5 py-0.5 rounded-md border border-hairline bg-surface text-xs font-medium text-ink hover:border-accent"
                          >
                            {formatSectionLabel(secId)}
                          </button>
                        ))}
                      </div>
                      <div className="border-l-2 border-accent pl-3 text-xs text-ink leading-relaxed">
                        {d.holding}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
