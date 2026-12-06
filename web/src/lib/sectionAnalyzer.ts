import type {
  LawSection,
  LegalGlossaryTerm,
  SectionFamily,
  SectionGuide
} from '../types';
import { formatLawFullName, formatLegalParagraphs } from './lawLabels';

function extractElements(text: string): string[] {
  const paragraphs = formatLegalParagraphs(text);
  const subClauses = paragraphs.filter((p) => /^\([๐-๙0-9]{1,2}\)/.test(p));
  if (subClauses.length >= 2) {
    return subClauses.slice(0, 6);
  }

  const firstPara = paragraphs[0] || text;
  const parts = firstPara
    .split(/(?=(?:ถ้า|เมื่อ|เว้นแต่|และ|หรือ)\s)/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12);

  if (parts.length >= 2) {
    return parts.slice(0, 4);
  }
  return paragraphs.slice(0, 4);
}

function extractLegalEffect(text: string): string {
  const sentences = text
    .replace(/\r\n/g, '\n')
    .split(/\n+/)
    .flatMap((l) => l.split(/\s+(?=ต้องระวางโทษ|ตกเป็นโมฆะ|เป็นโมฆียะ|ย่อม|ให้)/));

  const hit = sentences.find((s) =>
    /(ต้องระวางโทษ|ตกเป็นโมฆะ|เป็นโมฆียะ|ต้องใช้ค่าสินไหม|ย่อม|ให้ถือว่า|ท่านว่า)/.test(s)
  );
  if (hit && hit.trim().length >= 10) {
    return hit.trim();
  }
  return 'ก่อให้เกิดสิทธิ หน้าที่ หรือผลบังคับตามที่บัญญัติในมาตรานี้';
}

function extractExceptions(text: string, matchedFamily?: SectionFamily): string[] {
  const out: string[] = [];
  const paragraphs = formatLegalParagraphs(text);
  for (const p of paragraphs) {
    if (/(เว้นแต่|ภายใต้บังคับ|มิให้ใช้บังคับ)/.test(p)) {
      const idx = p.search(/(เว้นแต่|ภายใต้บังคับ|มิให้ใช้บังคับ)/);
      if (idx >= 0) {
        out.push(p.slice(idx).trim());
      }
    }
  }
  if (matchedFamily?.examTrap) {
    out.push(matchedFamily.examTrap);
  }
  return [...new Set(out)].slice(0, 3);
}

export function resolveSectionGuide(
  section: LawSection,
  curatedGuides: Record<string, SectionGuide>,
  families: SectionFamily[],
  glossary: LegalGlossaryTerm[]
): SectionGuide {
  const curated = curatedGuides[section.id];
  if (curated) {
    return {
      ...curated,
      isCurated: true
    };
  }

  let matchedFamily: SectionFamily | undefined;
  let matchedNodeNote = '';
  for (const fam of families) {
    if (fam.root.sectionId === section.id) {
      matchedFamily = fam;
      matchedNodeNote = fam.root.note;
      break;
    }
    for (const br of fam.branches) {
      const node = br.nodes.find((n) => n.sectionId === section.id);
      if (node) {
        matchedFamily = fam;
        matchedNodeNote = `${br.relation}: ${node.note}`;
        break;
      }
    }
    if (matchedFamily) break;
  }

  const lawName = formatLawFullName(section.code);
  const lastHeading = section.hierarchy[section.hierarchy.length - 1];
  const principle = matchedFamily
    ? `${matchedFamily.summary}${matchedNodeNote ? ` (${matchedNodeNote})` : ''}`
    : `วางหลักเกณฑ์ทางกฎหมายใน${lastHeading ? `หมวด ${lastHeading}` : lawName}`;

  const keyTerms: { term: string; meaning: string }[] = [];
  for (const g of glossary) {
    const baseTerm = g.term.split('(')[0].split('vs')[0].trim();
    const isLinked = g.relatedSections.includes(section.id);
    const appearsInText = baseTerm.length >= 3 && section.text.includes(baseTerm);
    if (isLinked || appearsInText) {
      keyTerms.push({ term: g.term, meaning: g.meaning });
      if (keyTerms.length >= 4) break;
    }
  }

  const scope =
    section.hierarchy.length > 0
      ? `ใช้บังคับในกรอบของ ${section.hierarchy.join(' / ')}`
      : `ใช้บังคับตามบทบัญญัติแห่ง${lawName}`;

  return {
    sectionId: section.id,
    elements: extractElements(section.text),
    legalEffect: extractLegalEffect(section.text),
    principle,
    interpretation: {
      keyTerms,
      scope,
      exceptions: extractExceptions(section.text, matchedFamily)
    },
    isCurated: false
  };
}
