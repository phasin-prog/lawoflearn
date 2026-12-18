import { useCallback, useEffect, useState } from 'react';
import { parseRoute, type RouteKey } from './navigation';

/**
 * Hash routing สำหรับ SPA แบบ offline/PWA (ไม่ต้องพึ่งเซิร์ฟเวอร์ rewrite)
 * ใช้รูปแบบ #/dashboard, #/knowledge ฯลฯ เปิดลิงก์ตรง/แชร์ลิงก์ได้
 */
export function useHashRoute(): [RouteKey, (route: RouteKey) => void] {
  const [route, setRoute] = useState<RouteKey>(() => parseRoute(window.location.hash));

  useEffect(() => {
    const onChange = () => setRoute(parseRoute(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  const navigate = useCallback((next: RouteKey) => {
    if (parseRoute(window.location.hash) === next) return;
    window.location.hash = `/${next}`;
  }, []);

  return [route, navigate];
}

const SECTION_ID_RE = /^[a-z]+-.+$/;

/** อ่านมาตราเป้าหมายจาก deep link เช่น #/knowledge?section=ccc-420 */
export function readSectionParam(hash: string = window.location.hash): string | null {
  const q = hash.indexOf('?');
  if (q === -1) return null;
  const raw = new URLSearchParams(hash.slice(q + 1)).get('section');
  if (!raw) return null;
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return null;
  }
  return SECTION_ID_RE.test(decoded) ? decoded : null;
}

/**
 * อัปเดต query `section` ใน hash ปัจจุบันด้วย replaceState
 * เพื่อให้แชร์ลิงก์/รีเฟรชแล้วเปิดมาตราที่กำลังอ่านอยู่ได้ โดยไม่ทำให้ route เปลี่ยน
 */
export function writeSectionParam(sectionId: string | null): void {
  const raw = window.location.hash || '#/dashboard';
  const q = raw.indexOf('?');
  const pathPart = q === -1 ? raw : raw.slice(0, q);
  const next = sectionId ? `${pathPart}?section=${encodeURIComponent(sectionId)}` : pathPart;
  if (next !== raw) window.history.replaceState(null, '', next);
}
