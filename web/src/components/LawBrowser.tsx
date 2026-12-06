import { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { CodeMeta, LawHierarchy, LawSection } from '../types';
import { loadHierarchy, loadLawShard } from '../lib/dataLoader';
import { DekaMap } from './DekaMap';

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
  const [viewMode, setViewMode] = useState<'tree' | 'deka' | 'list'>('tree');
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
      {/* Code Selector */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {codes.map((c) => {
          const active = selectedCode === c.code;
          return (
            <button
              key={c.code}
              onClick={() => setSelectedCode(c.code)}
              className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                active
                  ? 'bg-[#18181B] text-white border-[#18181B] dark:bg-[#F4F4F5] dark:text-[#111113] dark:border-[#F4F4F5]'
                  : 'bg-white dark:bg-[#18181B] text-[#52525B] dark:text-[#A1A1AA] border-[#E6E3DC] dark:border-[#2A2A2F]'
              }`}
            >
              {c.shortName} · {c.totalSections}
            </button>
          );
        })}
      </div>

      {/* Mode Switcher */}
      <div className="flex items-center justify-between gap-2 border-b border-[#E6E3DC] dark:border-[#2A2A2F] pb-2">
        <span className="text-xs font-semibold text-[#52525B] dark:text-[#A1A1AA] truncate">
          {hierarchy?.name || 'กำลังโหลด...'}
        </span>
        <div className="flex gap-3 shrink-0">
          {[
            { key: 'tree', label: 'ผังมาตรา' },
            { key: 'deka', label: 'ผังฎีกา' },
            { key: 'list', label: 'เรียงมาตรา' }
          ].map((m) => (
            <button
              key={m.key}
              onClick={() => setViewMode(m.key as 'tree' | 'deka' | 'list')}
              className={`pb-1 text-xs font-semibold border-b-2 transition ${
                viewMode === m.key
                  ? 'border-[#8B1E24] text-[#8B1E24] dark:border-[#E06C75] dark:text-[#E06C75]'
                  : 'border-transparent text-[#71717A] dark:text-[#A1A1AA]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {loading && <div className="py-10 text-center text-xs text-[#71717A]">กำลังโหลดตัวบท...</div>}

      {/* Tree View */}
      {!loading && viewMode === 'tree' && hierarchy && (
        <div className="rounded-xl border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] divide-y divide-[#E6E3DC] dark:divide-[#2A2A2F]">
          {hierarchy.tree.map((book) => {
            const isBookOpen = Boolean(expandedBooks[book.title]);
            return (
              <div key={book.title}>
                <button
                  onClick={() =>
                    setExpandedBooks((prev) => ({ ...prev, [book.title]: !prev[book.title] }))
                  }
                  className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-[#FAF9F5] dark:hover:bg-[#222226]"
                >
                  <div className="flex items-center gap-2 text-sm font-bold text-[#18181B] dark:text-[#F4F4F5]">
                    {isBookOpen ? (
                      <ChevronDown className="w-4 h-4 text-[#8B1E24] dark:text-[#E06C75] shrink-0" strokeWidth={1.5} />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-[#71717A] shrink-0" strokeWidth={1.5} />
                    )}
                    <span>{book.title}</span>
                  </div>
                  <span className="text-[11px] text-[#71717A] shrink-0">{book.count}</span>
                </button>

                {isBookOpen && (
                  <div className="border-t border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5]/60 dark:bg-[#111113]/40 divide-y divide-[#E6E3DC] dark:divide-[#2A2A2F]">
                    {book.children.map((grp) => {
                      const grpKey = `${book.title}::${grp.title}`;
                      const isGrpOpen = Boolean(expandedGroups[grpKey]);
                      return (
                        <div key={grpKey}>
                          <button
                            onClick={() =>
                              setExpandedGroups((prev) => ({ ...prev, [grpKey]: !prev[grpKey] }))
                            }
                            className="w-full flex items-center justify-between px-5 py-2.5 text-left text-xs font-semibold text-[#52525B] dark:text-[#A1A1AA]"
                          >
                            <span className="flex items-center gap-1.5">
                              {isGrpOpen ? (
                                <ChevronDown className="w-3.5 h-3.5 text-[#8B1E24] dark:text-[#E06C75]" strokeWidth={1.5} />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5 text-[#71717A]" strokeWidth={1.5} />
                              )}
                              {grp.title}
                            </span>
                            <span className="text-[11px] text-[#71717A]">{grp.count}</span>
                          </button>

                          {isGrpOpen && (
                            <div className="px-5 pb-3 space-y-1.5">
                              {grp.sections.map((s) => (
                                <button
                                  key={s.id}
                                  onClick={() => onOpenSection(s.id)}
                                  className="w-full text-left rounded-lg border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] px-3 py-2 hover:border-[#8B1E24] transition"
                                >
                                  <div className="text-xs font-bold text-[#8B1E24] dark:text-[#E06C75]">
                                    มาตรา {s.section}
                                  </div>
                                  <div className="font-law text-xs text-[#52525B] dark:text-[#A1A1AA] line-clamp-2 mt-0.5">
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

      {/* Deka Map */}
      {!loading && viewMode === 'deka' && (
        <DekaMap
          selectedCode={selectedCode}
          onOpenSection={onOpenSection}
          onPracticeSection={onPracticeSection}
        />
      )}

      {/* Flat List View */}
      {!loading && viewMode === 'list' && (
        <div className="space-y-3">
          {shards.length > 1 && (
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {shards.map((sh) => (
                <button
                  key={sh}
                  onClick={() => setSelectedShard(sh)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border ${
                    selectedShard === sh
                      ? 'bg-[#8B1E24] text-white border-[#8B1E24]'
                      : 'bg-white dark:bg-[#18181B] text-[#52525B] dark:text-[#A1A1AA] border-[#E6E3DC] dark:border-[#2A2A2F]'
                  }`}
                >
                  {sh.toUpperCase()}
                </button>
              ))}
            </div>
          )}

          <div className="rounded-xl border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] divide-y divide-[#E6E3DC] dark:divide-[#2A2A2F]">
            {shardSections.map((sec) => (
              <button
                key={sec.id}
                onClick={() => onOpenSection(sec.id)}
                className="w-full text-left px-4 py-3 hover:bg-[#FAF9F5] dark:hover:bg-[#222226] transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#8B1E24] dark:text-[#E06C75]">
                    มาตรา {sec.section}
                  </span>
                  {sec.caseCount > 0 && (
                    <span className="text-[11px] font-medium text-[#71717A] dark:text-[#A1A1AA]">
                      {sec.caseCount} คดี
                    </span>
                  )}
                </div>
                <p className="font-law mt-1 text-xs text-[#52525B] dark:text-[#A1A1AA] line-clamp-2 leading-relaxed">
                  {sec.text}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
