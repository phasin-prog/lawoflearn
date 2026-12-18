import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Search, X } from 'lucide-react';
import type { SearchDoc } from '../types';
import { ALL_NAV_ITEMS, type RouteKey } from '../app/navigation';
import { loadSearchDocs } from '../lib/dataLoader';
import { runSearch } from '../lib/search';
import { formatLawCode } from '../lib/lawLabels';

interface QuickJumpModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (route: RouteKey) => void;
  onOpenSection: (sectionId: string) => void;
}

type JumpItem =
  | { kind: 'route'; key: RouteKey; title: string; subtitle: string }
  | { kind: 'section'; id: string; title: string; subtitle: string };

export function QuickJumpModal({
  open,
  onClose,
  onNavigate,
  onOpenSection
}: QuickJumpModalProps) {
  const [query, setQuery] = useState('');
  const [docs, setDocs] = useState<SearchDoc[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    setQuery('');
    setActiveIndex(0);
    loadSearchDocs().then(setDocs).catch(console.error);
    const t = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => {
      window.clearTimeout(t);
      previousFocusRef.current?.focus?.();
    };
  }, [open]);

  const items = useMemo<JumpItem[]>(() => {
    const q = query.trim().toLowerCase();
    const routeHits: JumpItem[] = ALL_NAV_ITEMS.filter(
      (r) => !q || r.label.toLowerCase().includes(q) || r.key.includes(q)
    ).map((r) => ({
      kind: 'route',
      key: r.key,
      title: r.label,
      subtitle: 'ไปที่หน้าโมดูล'
    }));

    if (!q) {
      return routeHits;
    }

    const sectionHits: JumpItem[] = runSearch(docs, query, 10).map((d) => ({
      kind: 'section',
      id: d.id,
      title: `${formatLawCode(d.code)} มาตรา ${d.sec}`,
      subtitle: d.snippet
    }));

    return [...sectionHits, ...routeHits].slice(0, 12);
  }, [query, docs]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  function activateItem(item: JumpItem) {
    if (item.kind === 'route') {
      onNavigate(item.key);
    } else {
      onOpenSection(item.id);
    }
    onClose();
  }

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => (items.length > 0 ? (i + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => (items.length > 0 ? (i - 1 + items.length) % items.length : 0));
      } else if (e.key === 'Enter' && items[activeIndex]) {
        e.preventDefault();
        activateItem(items[activeIndex]);
      } else if (e.key === 'Tab') {
        const root = dialogRef.current;
        if (!root) return;
        const focusables = Array.from(
          root.querySelectorAll<HTMLElement>(
            'input,button:not([disabled]),[href],select,textarea,[tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, items, activeIndex]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-overlay px-4 pt-16 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="ค้นหามาตราและเปิดเมนูทั้งหมด"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-hairline bg-paper"
      >
        <div className="flex items-center gap-2 border-b border-hairline bg-surface px-4 py-3">
          <Search className="h-4 w-4 text-ink-muted shrink-0" strokeWidth={1.75} />
          <input
            ref={inputRef}
            type="text"
            aria-label="ค้นหามาตราหรือหน้า"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="พิมพ์เลขมาตรา เช่น 420, 288, ละเมิด หรือชื่อหน้า/โมดูล..."
            className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างค้นหาด่วน"
            className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-md text-ink-muted hover:text-ink"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        {!query.trim() && items.length > 0 && (
          <div className="border-b border-hairline bg-subtle/60 px-4 py-1.5 text-[11px] font-semibold text-ink-muted">
            โมดูลทั้งหมด
          </div>
        )}
        <div className="max-h-[60vh] overflow-y-auto divide-y divide-hairline">
          {items.length === 0 ? (
            <div className="py-10 text-center text-xs text-ink-muted">
              ไม่พบมาตราหรือหน้าที่ตรงกับ “{query}”
            </div>
          ) : (
            items.map((item, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={item.kind === 'route' ? `r-${item.key}` : `s-${item.id}`}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => activateItem(item)}
                  className={`flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition ${
                    active ? 'bg-accent-subtle' : 'bg-paper hover:bg-surface'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    {item.kind === 'section' ? (
                      <BookOpen className="mt-0.5 h-4 w-4 text-accent shrink-0" strokeWidth={1.75} />
                    ) : (
                      <ArrowRight className="mt-0.5 h-4 w-4 text-ink-muted shrink-0" strokeWidth={1.5} />
                    )}
                    <div className="min-w-0">
                      <div className={`text-xs font-bold ${active ? 'text-accent' : 'text-ink'}`}>
                        {item.title}
                      </div>
                      <div className="truncate text-[11px] text-ink-secondary">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 text-[11px] font-medium text-ink-muted">
                    {item.kind === 'section' ? 'มาตรา' : 'หน้า'}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-hairline bg-surface px-4 py-2 text-[11px] text-ink-muted">
          <span>↑↓ เลือก · Enter เปิด · Esc ปิด</span>
          <span>ค้นหาออฟไลน์ในเครื่อง</span>
        </div>
      </div>
    </div>
  );
}
