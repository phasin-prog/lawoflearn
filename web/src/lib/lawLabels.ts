export const LAW_CODE_LABELS: Record<string, string> = {
  ccc: 'ป.พ.พ.',
  pc: 'ป.อ.',
  cpc: 'ป.วิ.พ.',
  ccp: 'ป.วิ.อ.',
  constitution: 'รธน.',
  court: 'พระธรรมนูญศาลฯ',
  district: 'พ.ร.บ.ศาลแขวงฯ',
  bankruptcy: 'พ.ร.บ.ล้มละลาย',
  labor: 'กฎหมายแรงงาน',
  consumer: 'คุ้มครองผู้บริโภค',
  computer: 'พ.ร.บ.คอมพิวเตอร์'
};

export const LAW_CODE_FULL_NAMES: Record<string, string> = {
  ccc: 'ประมวลกฎหมายแพ่งและพาณิชย์',
  pc: 'ประมวลกฎหมายอาญา',
  cpc: 'ประมวลกฎหมายวิธีพิจารณาความแพ่ง',
  ccp: 'ประมวลกฎหมายวิธีพิจารณาความอาญา',
  constitution: 'รัฐธรรมนูญแห่งราชอาณาจักรไทย พ.ศ. ๒๕๖๐',
  court: 'พระธรรมนูญศาลยุติธรรม',
  district: 'กฎหมายวิธีพิจารณาความอาญาในศาลแขวง',
  bankruptcy: 'พระราชบัญญัติล้มละลาย',
  labor: 'กฎหมายคุ้มครองแรงงานและแรงงานสัมพันธ์',
  consumer: 'กฎหมายคุ้มครองผู้บริโภคและวิธีพิจารณาคดีผู้บริโภค',
  computer: 'พ.ร.บ.ว่าด้วยการกระทำความผิดเกี่ยวกับคอมพิวเตอร์'
};

export const LAW_CODE_OPTIONS = [
  { code: 'ccc', label: 'ป.พ.พ.' },
  { code: 'pc', label: 'ป.อ.' },
  { code: 'cpc', label: 'ป.วิ.พ.' },
  { code: 'ccp', label: 'ป.วิ.อ.' },
  { code: 'constitution', label: 'รธน.' },
  { code: 'court', label: 'พระธรรมนูญศาลฯ' },
  { code: 'district', label: 'พ.ร.บ.ศาลแขวงฯ' },
  { code: 'bankruptcy', label: 'พ.ร.บ.ล้มละลาย' },
  { code: 'labor', label: 'กฎหมายแรงงาน' },
  { code: 'consumer', label: 'คุ้มครองผู้บริโภค' },
  { code: 'computer', label: 'พ.ร.บ.คอมพิวเตอร์' }
] as const;

export function formatLawCode(code: string): string {
  return LAW_CODE_LABELS[code] || code;
}

export function formatLawFullName(code: string): string {
  return LAW_CODE_FULL_NAMES[code] || formatLawCode(code);
}

export function formatSectionRef(sectionId: string): string {
  const idx = sectionId.indexOf('-');
  if (idx === -1) return sectionId;
  const code = sectionId.slice(0, idx);
  const sec = sectionId.slice(idx + 1);
  return `${formatLawCode(code)} ม.${sec}`;
}

export function getLawCodeFromSectionId(sectionId: string): string {
  const idx = sectionId.indexOf('-');
  return idx === -1 ? sectionId : sectionId.slice(0, idx);
}

/**
 * แปลงข้อความอ้างมาตราที่ผู้ใช้พิมพ์เป็นรหัสมาตรา เช่น
 * "ป.พ.พ. 1382" -> "ccc-1382", "ป.อ. ม.157" -> "pc-157", "ccc-1382" -> "ccc-1382"
 * รองรับเลขอารบิกและเลขไทย รวมถึงมาตรา /ทวิ ตรี จัตวา คืน null ถ้าอ่านไม่ได้
 */
export function parseThaiSectionRef(input: string): string | null {
  const normalized = input
    .trim()
    .replace(/[๐-๙]/g, (d) => THAI_TO_ARABIC[d] ?? d)
    .replace(/\s+/g, ' ');

  // รูปแบบรหัสเดิม เช่น ccc-1382 (ประมวลฝั่งซ้ายต้องเป็นรหัสที่รู้จัก)
  const rawMatch = normalized.match(/^([a-z]+)-(.+)$/i);
  if (rawMatch) {
    const code = rawMatch[1].toLowerCase();
    const rest = rawMatch[2].trim();
    if (code in LAW_CODE_LABELS && rest) return `${code}-${rest}`;
    return null;
  }

  // รูปแบบตัวย่อไทย เรียงตัวย่อที่ยาวกว่าก่อน (เช่น ป.วิ.พ. ต้องลองก่อน ป.พ.พ.)
  const abbrevs = Object.entries(LAW_CODE_LABELS).sort((a, b) => b[1].length - a[1].length);
  for (const [code, label] of abbrevs) {
    if (!normalized.startsWith(label)) continue;
    const after = normalized
      .slice(label.length)
      .trim()
      .replace(/^(?:ม\.|มาตรา)\s*/, '');
    const num = after.match(/^(\d+(?:\/\d+)?(?:ทวิ|ตรี|จัตวา)?)/);
    return num ? `${code}-${num[1]}` : null;
  }
  return null;
}

const THAI_TO_ARABIC: Record<string, string> = {
  '๐': '0',
  '๑': '1',
  '๒': '2',
  '๓': '3',
  '๔': '4',
  '๕': '5',
  '๖': '6',
  '๗': '7',
  '๘': '8',
  '๙': '9'
};

export function parseSectionSortKey(sectionIdOrNum: string): number {
  const raw = sectionIdOrNum.includes('-')
    ? sectionIdOrNum.split('-').slice(1).join('-')
    : sectionIdOrNum;
  const normalized = raw.replace(/[๐-๙]/g, (d) => THAI_TO_ARABIC[d] ?? d);
  const match = normalized.match(/(\d+)(?:\/(\d+))?/);
  if (!match) return 999999;
  const main = parseInt(match[1], 10);
  const sub = match[2] ? parseInt(match[2], 10) / 100 : 0;
  const suffixBoost = /ทวิ/.test(normalized)
    ? 0.01
    : /ตรี/.test(normalized)
      ? 0.02
      : /จัตวา/.test(normalized)
        ? 0.03
        : 0;
  return main + sub + suffixBoost;
}

/**
 * Splits Thai statutory text into clean paragraphs (วรรค / อนุมาตรา) for comfortable reading.
 */
export function formatLegalParagraphs(text: string): string[] {
  if (!text) return [];
  const rawLines = text
    .replace(/\r\n/g, '\n')
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);

  const paragraphs: string[] = [];
  for (const line of rawLines) {
    // Also split inline sub-clauses like " (1) " or " (๒) " if a single long paragraph bundles them
    const splitSub = line.split(/(?<=\s)(?=\([๐-๙0-9]{1,2}\)\s)/);
    for (const part of splitSub) {
      const cleaned = part.trim();
      if (cleaned) paragraphs.push(cleaned);
    }
  }
  return paragraphs;
}
