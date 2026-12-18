import type { LawSection } from '../types';
import { formatSectionRef, parseSectionSortKey } from './lawLabels';

export interface McqOption {
  id: string;
  label: string;
  isCorrect: boolean;
}

export interface McqQuestion {
  id: string;
  kind: 'identify-section' | 'identify-text';
  sectionId: string;
  code: string;
  prompt: string;
  options: McqOption[];
  /** ตัวบทเต็มของมาตราที่ถูก (แสดงเป็นคำอธิบายหลังตอบ) */
  explanation: string;
}

/** ตัวสร้างเลขสุ่มแบบกำหนดได้ (seeded) เพื่อให้ชุดข้อสอบทำซ้ำ/ตรวจย้อนได้ */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shuffled<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function snippet(text: string, max = 260): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max)}…` : clean;
}

/**
 * สร้างข้อสอบปรนัยจากตัวบทที่มีอยู่แล้วในเครื่อง (ไม่ใช้ API/ข้อมูลภายนอก)
 * - identify-section: ให้ตัวบท เลือกมาตราที่ถูกต้อง
 * - identify-text: ให้เลขมาตรา เลือกข้อความตัวบทที่ถูกต้อง
 * ตัวลวงมาจากมาตราใกล้เคียงในประมวลฉบับเดียวกัน
 */
export function generateMcqQuestions(
  sections: LawSection[],
  opts: { count?: number; seed: string }
): McqQuestion[] {
  const count = opts.count ?? 10;
  const rng = mulberry32(hashSeed(opts.seed));
  const eligible = sections.filter((s) => s.text.trim().length >= 80);
  if (eligible.length < 4) return [];

  const picked = shuffled(eligible, rng).slice(0, count);
  const questions: McqQuestion[] = [];

  picked.forEach((section, index) => {
    const kind: McqQuestion['kind'] = index % 2 === 0 ? 'identify-section' : 'identify-text';
    const sameCode = eligible.filter((s) => s.code === section.code && s.id !== section.id);
    const nearby = [...sameCode].sort(
      (a, b) =>
        Math.abs(parseSectionSortKey(a.id) - parseSectionSortKey(section.id)) -
        Math.abs(parseSectionSortKey(b.id) - parseSectionSortKey(section.id))
    );
    const distractors = shuffled(nearby.slice(0, 12), rng).slice(0, 3);
    if (distractors.length < 3) return;

    const labels =
      kind === 'identify-section'
        ? [section, ...distractors].map((s) => formatSectionRef(s.id))
        : [section, ...distractors].map((s) => snippet(s.text, 180));

    const options: McqOption[] = shuffled(
      labels.map((label, i) => ({
        id: `opt-${index}-${i}`,
        label,
        isCorrect: i === 0
      })),
      rng
    );

    questions.push({
      id: `${section.id}::${opts.seed}::${index}`,
      kind,
      sectionId: section.id,
      code: section.code,
      prompt:
        kind === 'identify-section'
          ? `ตัวบทต่อไปนี้บัญญัติไว้ในมาตราใด?\n\n“${snippet(section.text)}”`
          : `${formatSectionRef(section.id)} บัญญัติไว้อย่างไร? เลือกข้อความที่ถูกต้องที่สุด`
              ,
      options,
      explanation: section.text
    });
  });

  return questions;
}
