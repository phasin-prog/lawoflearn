import type { FileAttachment, TimelineEvent, WorkspaceCase } from './db';

/** ขนาดไฟล์แนบสูงสุดต่อไฟล์ (IndexedDB ในเบราว์เซอร์มีโควตา และฐานข้อมูลต้องพกพาได้) */
export const MAX_ATTACHMENT_BYTES = 2 * 1024 * 1024;

export interface AttachmentMeta {
  name: string;
  type: string;
  size: number;
}

/** ตรวจสอบไฟล์ก่อนแนบ คืนข้อความผิดพลาดหรือ null ถ้าใช้ได้ */
export function validateAttachmentMeta(meta: AttachmentMeta): string | null {
  if (!meta.name.trim()) return 'ไฟล์ไม่มีชื่อ';
  if (!Number.isFinite(meta.size) || meta.size < 0) return 'ขนาดไฟล์ไม่ถูกต้อง';
  if (meta.size > MAX_ATTACHMENT_BYTES)
    return `ไฟล์ใหญ่เกินไป (${formatFileSize(meta.size)}) · แนบได้สูงสุด ${formatFileSize(MAX_ATTACHMENT_BYTES)} ต่อไฟล์`;
  return null;
}

/** แปลง ArrayBuffer เป็น base64 แบบแบ่งช่วง (กัน call stack ล้นกับไฟล์ใหญ่) */
export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const CHUNK = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(binary);
}

/** สร้างเรคอร์ดไฟล์แนบจากไฟล์ที่ผู้ใช้เลือกในเครื่อง (อ่านด้วย File.arrayBuffer เท่านั้น) */
export async function fileToAttachment(file: File): Promise<FileAttachment> {
  const buffer = await file.arrayBuffer();
  return {
    fileName: file.name,
    mimeType: file.type || 'application/octet-stream',
    size: file.size,
    dataBase64: arrayBufferToBase64(buffer),
    addedAt: Date.now()
  };
}

/** ลิงก์ดาวน์โหลดไฟล์แนบกลับจากข้อมูลที่เก็บในเครื่อง */
export function attachmentDataUrl(a: FileAttachment): string {
  return `data:${a.mimeType};base64,${a.dataBase64}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/** จำนวนวันที่เหลือถึงกำหนด (เศษของวันปัดขึ้น, ติดลบ = เลยกำหนดแล้ว) */
export function daysUntil(deadlineAt: number, now: number): number {
  const days = Math.ceil((deadlineAt - now) / (24 * 60 * 60 * 1000));
  return days === 0 ? 0 : days;
}

/** เส้นเวลาเรียงตามวันขึ้นก่อนเสมอ (ไม่แก้ลำดับเดิมของอาร์เรย์ต้นฉบับ) */
export function sortedTimeline(events: TimelineEvent[]): TimelineEvent[] {
  return [...events].sort((a, b) => a.date - b.date);
}

/**
 * ความครบถ้วนของแฟ้มคดีในเครื่อง (% จากเช็กลิสต์ 5 ข้อ)
 * ใช้เตือนว่าแฟ้มยังขาดส่วนใด ไม่ใช่คะแนนทางกฎหมาย
 */
export function caseCompleteness(c: WorkspaceCase): number {
  const checks = [
    c.deadlineAt !== undefined,
    c.timeline.length > 0,
    c.evidence.length > 0,
    c.documents.length > 0,
    c.linkedSections.length > 0
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

export function formatDateTime(ts: number): string {
  return new Date(ts).toLocaleString('th-TH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}
