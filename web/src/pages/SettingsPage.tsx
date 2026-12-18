import { SearchAndSettings } from '../components/SearchAndSettings';
import type { Catalog } from '../types';

interface SettingsPageProps {
  catalog: Catalog;
  darkMode: boolean;
  onToggleDark: () => void;
  fontSize: number;
  onChangeFontSize: (size: number) => void;
  onOpenSection: (sectionId: string) => void;
}

/** Search + Settings / Data Management · ค้นหาทุก scope, โหมดมืด/ขนาดตัวอักษร, นำเข้าและส่งออกข้อมูล */
export function SettingsPage(props: SettingsPageProps) {
  return (
    <div>
      <h1 className="sr-only">ค้นหาและตั้งค่า</h1>
      <SearchAndSettings {...props} />
    </div>
  );
}
