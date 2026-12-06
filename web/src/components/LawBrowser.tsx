import { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, FolderTree, GitBranch, List, Briefcase } from 'lucide-react';
import type { CodeMeta, LawHierarchy, LawSection } from '../types';
import { loadHierarchy, loadLawShard } from '../lib/dataLoader';
import { DekaMap } from './DekaMap';

interface LawBrowserProps {
  codes: CodeMeta[];
  shardManifest: Record<string, string[]>;
  onOpenSection: (sectionId: string) => void;
  onPracticeSection?: (sectionId: string) => void;
}

export function LawBrowser({ codes, shardManifest, onOpenSection, onPracticeSection }: LawBrowserProps) {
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
      {/* Code Selector Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {codes.map((c) => (
          <button
            key={c.code}
            onClick={() => setSelectedCode(c.code)}
            className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
              selectedCode === c.code
                ? 'bg-blue-900 text-white border-blue-900 shadow-sm'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
            }`}
          >
            {c.shortName} ({c.totalSections})
          </button>
        ))}
      </div>

      {/* Mode Toggle */}
      <div className="flex items-center justify-between gap-2 bg-white dark:bg-slate-800 p-2 rounded-xl border border-slate-200 dark:border-slate-700">
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 pl-2 truncate">
          {hierarchy?.name || 'กำลังโหลด...'}
        </span>
        <div className="flex rounded-lg bg-slate-100 dark:bg-slate-700 p-0.5 shrink-0">
          <button
            onClick={() => setViewMode('tree')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition ${
              viewMode === 'tree'
                ? 'bg-white dark:bg-slate-900 text-blue-900 dark:text-blue-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <FolderTree className="w-3.5 h-3.5" />
            ผังมาตรา
          </button>
          <button
            onClick={() => setViewMode('deka')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition ${
              viewMode === 'deka'
                ? 'bg-white dark:bg-slate-900 text-blue-900 dark:text-blue-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            ผังฎีกา
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition ${
              viewMode === 'list'
                ? 'bg-white dark:bg-slate-900 text-blue-900 dark:text-blue-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            เรียงมาตรา
          </button>
        </div>
      </div>

      {loading && (
        <div className="text-center py-8 text-xs text-slate-500">กำลังโหลดข้อมูลประมวลกฎหมาย...</div>
      )}

      {/* Interactive Tree View */}
      {!loading && viewMode === 'tree' && hierarchy && (
        <div className="space-y-2.5">
          {hierarchy.tree.map((book) => {
            const isBookOpen = Boolean(expandedBooks[book.title]);
            return (
              <div
                key={book.title}
                className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden"
              >
                <button
                  onClick={() =>
                    setExpandedBooks((prev) => ({ ...prev, [book.title]: !prev[book.title] }))
                  }
                  className="w-full flex items-center justify-between p-3.5 text-left hover:bg-slate-50 dark:hover:bg-slate-700/50"
                >
                  <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
                    {isBookOpen ? (
                      <ChevronDown className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <span>{book.title}</span>
                  </div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0">
                    {book.count} มาตรา
                  </span>
                </button>

                {isBookOpen && (
                  <div className="border-t border-slate-100 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-700">
                    {book.children.map((grp) => {
                      const grpKey = `${book.title}::${grp.title}`;
                      const isGrpOpen = Boolean(expandedGroups[grpKey]);
                      return (
                        <div key={grpKey} className="bg-slate-50/50 dark:bg-slate-800/40">
                          <button
                            onClick={() =>
                              setExpandedGroups((prev) => ({ ...prev, [grpKey]: !prev[grpKey] }))
                            }
                            className="w-full flex items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-slate-700 dark:text-slate-200"
                          >
                            <span className="flex items-center gap-1.5">
                              {isGrpOpen ? (
                                <ChevronDown className="w-3.5 h-3.5 text-blue-600" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                              )}
                              {grp.title}
                            </span>
                            <span className="text-slate-400">{grp.count}</span>
                          </button>

                          {isGrpOpen && (
                            <div className="px-3 pb-3 space-y-1.5">
                              {grp.sections.map((s) => (
                                <button
                                  key={s.id}
                                  onClick={() => onOpenSection(s.id)}
                                  className="w-full text-left rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700 p-2.5 hover:border-blue-400 transition"
                                >
                                  <div className="text-xs font-bold text-blue-800 dark:text-blue-300">
                                    มาตรา {s.section}
                                  </div>
                                  <div className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 mt-0.5">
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

      {!loading && viewMode === 'deka' && (
        <DekaMap
          selectedCode={selectedCode}
          onOpenSection={onOpenSection}
          onPracticeSection={onPracticeSection}
        />
      )}

      {/* Flat List View with Shard Selector */}
      {!loading && viewMode === 'list' && (
        <div className="space-y-3">
          {shards.length > 1 && (
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {shards.map((sh) => (
                <button
                  key={sh}
                  onClick={() => setSelectedShard(sh)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                    selectedShard === sh
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {sh.toUpperCase()}
                </button>
              ))}
            </div>
          )}

          <div className="space-y-2">
            {shardSections.map((sec) => (
              <button
                key={sec.id}
                onClick={() => onOpenSection(sec.id)}
                className="w-full text-left rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3.5 hover:border-blue-400 transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-blue-900 dark:text-blue-300">
                    มาตรา {sec.section}
                  </span>
                  {sec.caseCount > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                      <Briefcase className="w-3 h-3" />
                      {sec.caseCount} คดี
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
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
