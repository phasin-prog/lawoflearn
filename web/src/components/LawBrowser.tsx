import { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { CodeMeta, LawHierarchy, LawSection } from '../types';
import { loadHierarchy, loadLawShard } from '../lib/dataLoader';
import { DekaMap } from './DekaMap';
import { SectionFamilyMap } from './SectionFamilyMap';
import { handleTabListKeyDown } from '../lib/a11y';

interface LawBrowserProps {
  codes: CodeMeta[];
  shardManifest: Record<string, string[]>;
  onOpenSection: (sectionId: string) => void;
  onPracticeSection?: (sectionId: string) => void;
}

export function LawBrowser({
  codes,
  shardManifest,
  onOpenSection,
  onPracticeSection
}: LawBrowserProps) {
  const [selectedCode, setSelectedCode] = useState<string>(codes[0]?.code || 'ccc');
  const [viewMode, setViewMode] = useState<'tree' | 'families' | 'deka' | 'list'>('tree');
  const [hierarchy, setHierarchy] = useState<LawHierarchy | null>(null);
  const [expandedBooks, setExpandedBooks] = useState<Record<string, boolean>>({});
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [selectedShard, setSelectedShard] = useState<string>('');
  const [shardSections, setShardSections] = useState<LawSection[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    loadHierarchy(selectedCode)
      .then((data) => {
        if (!active) return;
        setHierarchy(data);
        if (data.tree[0]) {
          setExpandedBooks({ [data.tree[0].title]: true });
        }
        const shards = shardManifest[selectedCode] || [selectedCode];
        setSelectedShard(shards[0] || selectedCode);
      })
      .catch(console.error)
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCode, shardManifest]);

  useEffect(() => {
    if (viewMode !== 'list' || !selectedShard) return;
    let active = true;
    setLoading(true);
    loadLawShard(selectedShard)
      .then((list) => {
        if (active) setShardSections(list);
      })
      .catch(console.error)
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [viewMode, selectedShard]);

  const shards = shardManifest[selectedCode] || [selectedCode];

  return (
    <div className="space-y-4">
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {codes.map((c) => {
          const active = selectedCode === c.code;
          return (
            <button
              key={c.code}
              onClick={() => setSelectedCode(c.code)}
              aria-pressed={active}
              className={`min-h-[36px] shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                active
                  ? 'bg-ink text-paper border-ink'
                  : 'bg-surface text-ink-secondary border-hairline hover:border-accent'
              }`}
            >
              {c.shortName} · <span className="tabular-nums">{c.totalSections}</span>
            </button>
          );
        })}
      </div>

      <div className="space-y-2 border-b border-hairline pb-2">
        <div className="text-xs font-semibold text-ink-secondary truncate">
          {hierarchy?.name || 'กำลังโหลด...'}
        </div>
        <div
          role="tablist"
          aria-label="รูปแบบการแสดงผลประมวลกฎหมาย"
          onKeyDown={(e) =>
            handleTabListKeyDown(
              e,
              ['tree', 'families', 'deka', 'list'] as const,
              viewMode,
              (next) => setViewMode(next)
            )
          }
          className="flex gap-4 overflow-x-auto"
        >
          {[
            { key: 'tree', label: 'ผังมาตรา' },
            { key: 'families', label: 'ตระกูลมาตรา' },
            { key: 'deka', label: 'ผังฎีกา' },
            { key: 'list', label: 'เรียงมาตรา' }
          ].map((m) => {
            const active = viewMode === m.key;
            return (
              <button
                key={m.key}
                role="tab"
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                onClick={() => setViewMode(m.key as 'tree' | 'families' | 'deka' | 'list')}
                className={`min-h-[32px] shrink-0 pb-1 text-xs font-semibold border-b-2 transition ${
                  active ? 'border-accent text-accent' : 'border-transparent text-ink-muted'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {loading && <div className="py-10 text-center text-xs text-ink-muted">กำลังโหลดตัวบท...</div>}

      {!loading && viewMode === 'tree' && hierarchy && (
        <div className="rounded-xl border border-hairline bg-surface divide-y divide-hairline">
          {hierarchy.tree.map((book) => {
            const isBookOpen = Boolean(expandedBooks[book.title]);
            return (
              <div key={book.title}>
                <button
                  aria-expanded={isBookOpen}
                  onClick={() =>
                    setExpandedBooks((prev) => ({ ...prev, [book.title]: !prev[book.title] }))
                  }
                  className="min-h-[44px] w-full flex items-center justify-between px-4 py-3 text-left hover:bg-paper"
                >
                  <div className="flex items-center gap-2 text-sm font-bold text-ink">
                    {isBookOpen ? (
                      <ChevronDown className="w-4 h-4 text-accent shrink-0" strokeWidth={1.5} />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-ink-muted shrink-0" strokeWidth={1.5} />
                    )}
                    <span>{book.title}</span>
                  </div>
                  <span className="tabular-nums text-xs text-ink-muted shrink-0">{book.count}</span>
                </button>

                {isBookOpen && (
                  <div className="border-t border-hairline bg-paper/70 divide-y divide-hairline">
                    {book.children.map((grp) => {
                      const grpKey = `${book.title}::${grp.title}`;
                      const isGrpOpen = Boolean(expandedGroups[grpKey]);
                      return (
                        <div key={grpKey}>
                          <button
                            aria-expanded={isGrpOpen}
                            onClick={() =>
                              setExpandedGroups((prev) => ({ ...prev, [grpKey]: !prev[grpKey] }))
                            }
                            className="min-h-[40px] w-full flex items-center justify-between px-5 py-2.5 text-left text-xs font-semibold text-ink-secondary"
                          >
                            <span className="flex items-center gap-1.5">
                              {isGrpOpen ? (
                                <ChevronDown className="w-3.5 h-3.5 text-accent" strokeWidth={1.5} />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5 text-ink-muted" strokeWidth={1.5} />
                              )}
                              {grp.title}
                            </span>
                            <span className="tabular-nums text-xs text-ink-muted">{grp.count}</span>
                          </button>

                          {isGrpOpen && (
                            <div className="px-5 pb-3 space-y-1.5">
                              {grp.sections.map((s) => (
                                <button
                                  key={s.id}
                                  onClick={() => onOpenSection(s.id)}
                                  className="w-full text-left rounded-lg border border-hairline bg-surface px-3 py-2.5 hover:border-accent transition"
                                >
                                  <div className="text-xs font-bold text-accent">
                                    มาตรา {s.section}
                                  </div>
                                  <div className="font-law font-law-snippet text-xs text-ink-secondary line-clamp-2 mt-0.5">
                                    {s.preview}
                                  </div>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {!loading && viewMode === 'families' && (
        <SectionFamilyMap
          onOpenSection={onOpenSection}
          onPracticeSection={onPracticeSection}
        />
      )}

      {!loading && viewMode === 'deka' && (
        <DekaMap
          selectedCode={selectedCode}
          onOpenSection={onOpenSection}
          onPracticeSection={onPracticeSection}
        />
      )}

      {!loading && viewMode === 'list' && (
        <div className="space-y-3">
          {shards.length > 1 && (
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {shards.map((sh) => (
                <button
                  key={sh}
                  onClick={() => setSelectedShard(sh)}
                  className={`min-h-[34px] px-2.5 py-1 rounded-md text-xs font-semibold border ${
                    selectedShard === sh
                      ? 'bg-accent text-on-accent border-accent'
                      : 'bg-surface text-ink-secondary border-hairline'
                  }`}
                >
                  {sh.toUpperCase()}
                </button>
              ))}
            </div>
          )}

          <div className="rounded-xl border border-hairline bg-surface divide-y divide-hairline">
            {shardSections.map((sec) => (
              <button
                key={sec.id}
                onClick={() => onOpenSection(sec.id)}
                className="w-full text-left px-4 py-3 hover:bg-paper transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-accent">มาตรา {sec.section}</span>
                  {sec.caseCount > 0 && (
                    <span className="tabular-nums text-xs font-medium text-ink-muted">
                      {sec.caseCount} คดี
                    </span>
                  )}
                </div>
                <p className="font-law font-law-snippet mt-1 text-xs text-ink-secondary line-clamp-2 leading-relaxed">
                  {sec.text}
                </p>
                {(sec.sourceName || sec.snapshotDate) && (
                  <p className="tabular-nums mt-1 text-[11px] text-ink-muted">
                    {sec.sourceName ?? 'ที่มาไม่ระบุ'}
                    {sec.snapshotDate ? ` · ชุดข้อมูล ${sec.snapshotDate}` : ''}
                    {sec.isRepealed ? ' · ถูกยกเลิก' : ''}
                  </p>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
