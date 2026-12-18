import type { KeyboardEvent } from 'react';

/**
 * การนำทางด้วยคีย์บอร์ดสำหรับ tablist ตาม WAI-ARIA Tabs Pattern:
 * ArrowLeft/ArrowRight/ArrowUp/ArrowDown เลื่อนโฟกัส, Home/End ไปแท็บแรก/สุดท้าย
 */
export function handleTabListKeyDown<T extends string>(
  e: KeyboardEvent<HTMLElement>,
  keys: readonly T[],
  current: T,
  onChange: (key: T) => void
): void {
  if (keys.length === 0) return;
  const idx = keys.indexOf(current);
  let nextIdx = idx;
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
    nextIdx = (idx + 1) % keys.length;
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
    nextIdx = (idx - 1 + keys.length) % keys.length;
  } else if (e.key === 'Home') {
    nextIdx = 0;
  } else if (e.key === 'End') {
    nextIdx = keys.length - 1;
  } else {
    return;
  }
  e.preventDefault();
  onChange(keys[nextIdx]);
  const tabs = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]'));
  tabs[nextIdx]?.focus();
}
