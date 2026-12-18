import { describe, expect, it } from 'vitest';
import type { LawSection } from '../../types';
import {
  formatLawCode,
  formatLawFullName,
  formatLegalParagraphs,
  formatSectionRef,
  parseSectionSortKey,
  parseThaiSectionRef
} from '../lawLabels';
import { resolveSectionGuide } from '../sectionAnalyzer';

describe('law labels', () => {
  it('formats codes and section refs', () => {
    expect(formatLawCode('ccc')).toBe('ป.พ.พ.');
    expect(formatLawCode('unknown')).toBe('unknown');
    expect(formatLawFullName('pc')).toContain('ประมวลกฎหมายอาญา');
    expect(formatSectionRef('ccc-1382')).toBe('ป.พ.พ. ม.1382');
  });

  it('parses Thai section references', () => {
    expect(parseThaiSectionRef('ป.พ.พ. 1382')).toBe('ccc-1382');
    expect(parseThaiSectionRef('ป.อ. ม.157')).toBe('pc-157');
    expect(parseThaiSectionRef('ccc-1382')).toBe('ccc-1382');
    expect(parseThaiSectionRef('ป.วิ.พ. มาตรา ๒๒๕')).toBe('cpc-225');
    expect(parseThaiSectionRef('ไม่ใช่มาตรา')).toBeNull();
  });

  it('sorts sub-sections and special suffixes correctly', () => {
    expect(parseSectionSortKey('ccc-193/1')).toBeCloseTo(193.01);
    expect(parseSectionSortKey('pc-12 ทวิ')).toBeCloseTo(12.01);
    expect(parseSectionSortKey('ccc-193/2')).toBeGreaterThan(parseSectionSortKey('ccc-193/1'));
    expect(parseSectionSortKey('pc-30')).toBeGreaterThan(parseSectionSortKey('pc-29/9'));
  });

  it('splits paragraphs and sub-clauses', () => {
    const paras = formatLegalParagraphs('วรรคหนึ่ง\nวรรคสอง (๑) ข้อหนึ่ง (๒) ข้อสอง');
    expect(paras.length).toBeGreaterThanOrEqual(3);
  });
});

describe('sectionAnalyzer fallback guide', () => {
  const section: LawSection = {
    id: 'ccc-9999',
    code: 'ccc',
    section: '9999',
    sectionThai: '๙๙๙๙',
    text: 'มาตรา 9999 ถ้าผู้ใดกระทำการโดยประมาทเลินเล่อจนเป็นเหตุให้ผู้อื่นได้รับความเสียหาย ผู้นั้นต้องใช้ค่าสินไหมทดแทน เว้นแต่จะพิสูจน์ได้ว่าตนมิได้ประมาท',
    hierarchy: ['บรรพ 2 หนี้', 'ลักษณะ 1 บทเบ็ดเสร็จทั่วไป'],
    relatedSections: [],
    ruCourses: [],
    isRepealed: false,
    caseCount: 0,
    shard: 'ccc-b6'
  };

  it('builds non-curated guide from statute text', () => {
    const guide = resolveSectionGuide(section, {}, [], []);
    expect(guide.isCurated).toBe(false);
    expect(guide.sectionId).toBe('ccc-9999');
    expect(guide.elements.length).toBeGreaterThan(0);
    expect(guide.legalEffect.length).toBeGreaterThan(0);
    expect(guide.interpretation.exceptions.length).toBeGreaterThan(0);
    expect(guide.interpretation.scope).toContain('บรรพ 2 หนี้');
  });
});
