import {
  BookOpen,
  Briefcase,
  CalendarRange,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  PenTool,
  Scale,
  Search,
  type LucideIcon
} from 'lucide-react';

/** Route keys ตาม Information Architecture ใน PRD §3 (Phase 1: Learning Platform) */
export type RouteKey =
  | 'dashboard'
  | 'curriculum'
  | 'planner'
  | 'knowledge'
  | 'exam'
  | 'reasoning'
  | 'workspace'
  | 'resources'
  | 'settings';

export interface NavItem {
  key: RouteKey;
  label: string;
  icon: LucideIcon;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'ภาพรวม',
    items: [{ key: 'dashboard', label: 'ภาพรวม', icon: LayoutDashboard }]
  },
  {
    label: 'วิชาการ (Academic)',
    items: [
      { key: 'curriculum', label: 'หลักสูตรและรายวิชา', icon: GraduationCap },
      { key: 'planner', label: 'แผนการเรียน (Study Planner)', icon: CalendarRange }
    ]
  },
  {
    label: 'ฐานความรู้กฎหมาย',
    items: [{ key: 'knowledge', label: 'ประมวลกฎหมาย', icon: BookOpen }]
  },
  {
    label: 'เตรียมสอบและฝึกวินิจฉัย',
    items: [
      { key: 'exam', label: 'ฝึกสอบ (อัตนัย + ปรนัย)', icon: PenTool },
      { key: 'reasoning', label: 'วินิจฉัยกฎหมาย', icon: Scale }
    ]
  },
  {
    label: 'พื้นที่ทำงานคดี',
    items: [{ key: 'workspace', label: 'จัดการแฟ้มคดีและร่างเอกสาร', icon: FolderKanban }]
  },
  {
    label: 'ทรัพยากร',
    items: [{ key: 'resources', label: 'คลังคดีและภาษากฎหมาย', icon: Briefcase }]
  },
  {
    label: 'ค้นหาและตั้งค่า',
    items: [{ key: 'settings', label: 'ค้นหา / ตั้งค่า', icon: Search }]
  }
];

export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

/** แถบนำทางล่างบนมือถือ (ป้ายสั้น คงคำที่ผู้ใช้เดิมคุ้นเคย) */
export const MOBILE_NAV: { key: RouteKey; label: string; icon: LucideIcon }[] = [
  { key: 'dashboard', label: 'ภาพรวม', icon: LayoutDashboard },
  { key: 'curriculum', label: 'คอร์สติว', icon: GraduationCap },
  { key: 'knowledge', label: 'ประมวล', icon: BookOpen },
  { key: 'exam', label: 'ฝึกสอบ', icon: PenTool },
  { key: 'settings', label: 'ค้นหา', icon: Search }
];

const ROUTE_KEYS = new Set<string>(ALL_NAV_ITEMS.map((i) => i.key));

export function parseRoute(hash: string): RouteKey {
  const raw = hash.replace(/^#\/?/, '').split(/[?/]/)[0];
  return ROUTE_KEYS.has(raw) ? (raw as RouteKey) : 'dashboard';
}

export function routeLabel(key: RouteKey): string {
  return ALL_NAV_ITEMS.find((i) => i.key === key)?.label ?? 'Law for Learn';
}
