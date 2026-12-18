import type { ReactNode } from 'react';
import { Search } from 'lucide-react';
import { MOBILE_NAV, NAV_GROUPS, routeLabel, type RouteKey } from './navigation';

interface AppShellProps {
  route: RouteKey;
  onNavigate: (route: RouteKey) => void;
  onOpenQuickJump?: () => void;
  statsLine: string;
  children: ReactNode;
  sheet?: ReactNode;
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-baseline gap-2">
      <span className="text-base font-bold tracking-tight text-ink">Law for Learn</span>
      {!compact && <span className="text-xs font-medium text-accent">นิติรามฯ x งานคดี</span>}
      {compact && <span className="text-xs font-medium text-accent">x งานคดี</span>}
    </div>
  );
}

/**
 * โครงหน้าหลักตาม PRD §6.2:
 * Desktop = Sidebar + Main Content, Mobile = Compact Navigation (แถบล่าง)
 */
export function AppShell({ route, onNavigate, onOpenQuickJump, statsLine, children, sheet }: AppShellProps) {
  return (
    <div className="min-h-screen bg-paper text-ink">
      {/* Sidebar (Desktop) */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-hairline bg-surface lg:flex">
        <div className="border-b border-hairline px-5 py-4">
          <Brand />
          <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">
            ระบบนิเวศการเรียนรู้กฎหมายและฝึกทักษะทางกฎหมาย
          </p>
        </div>

        <nav aria-label="เมนูหลัก" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="px-2 pb-1.5 text-[11px] font-semibold tracking-wide text-ink-muted">
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = route === item.key;
                  return (
                    <button
                      key={item.key}
                      onClick={() => onNavigate(item.key)}
                      aria-current={active ? 'page' : undefined}
                      className={`flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition ${
                        active
                          ? 'bg-accent-subtle font-semibold text-accent'
                          : 'font-medium text-ink-secondary hover:bg-subtle'
                      }`}
                    >
                      <Icon className="h-5 w-5 shrink-0" strokeWidth={active ? 2 : 1.5} />
                      <span className="leading-snug">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-hairline px-5 py-3">
          <p className="tabular-nums text-[11px] text-ink-muted">{statsLine}</p>
          <p className="mt-0.5 text-[11px] text-ink-muted">ใช้งานออฟไลน์ได้ 100% ในเครื่องนี้</p>
        </div>
      </aside>

      <div className="lg:pl-64">
        {/* Topbar */}
        <header className="sticky top-0 z-30 border-b border-hairline bg-paper/95 backdrop-blur-sm">
          <div className="mx-auto flex max-w-2xl items-baseline justify-between gap-3 px-4 py-3 lg:max-w-5xl">
            <span className="lg:hidden">
              <Brand compact />
            </span>
            <span className="hidden text-sm font-semibold text-ink lg:block">{routeLabel(route)}</span>
            <div className="flex items-center gap-2.5">
              {onOpenQuickJump && (
                <button
                  type="button"
                  onClick={onOpenQuickJump}
                  aria-label="ค้นหาและเมนูทั้งหมด"
                  className="min-h-[32px] inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-hairline bg-surface px-2.5 py-1 text-xs text-ink-secondary transition hover:border-accent"
                >
                  <Search className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} />
                  <span>ค้นหา / เมนู</span>
                </button>
              )}
              <span className="tabular-nums text-[11px] text-ink-muted hidden sm:inline">{statsLine}</span>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-2xl px-4 py-5 pb-24 lg:max-w-5xl lg:pb-12">
          {children}
        </main>

        {/* Bottom navigation (Mobile / Tablet) */}
        <nav
          aria-label="เมนูหลัก"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-paper/95 pb-safe backdrop-blur-sm lg:hidden"
        >
          <div className="mx-auto grid max-w-2xl grid-cols-5">
            {MOBILE_NAV.map((item) => {
              const Icon = item.icon;
              const active = route === item.key;
              return (
                <button
                  key={item.key}
                  onClick={() => onNavigate(item.key)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[52px] flex-col items-center justify-center gap-1 py-2 text-[11px] transition ${
                    active ? 'font-semibold text-accent' : 'font-medium text-ink-muted'
                  }`}
                >
                  <Icon className="h-5 w-5" strokeWidth={active ? 2 : 1.5} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {sheet}
    </div>
  );
}
