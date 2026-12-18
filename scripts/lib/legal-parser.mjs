import { thaiToArabic } from './thai-utils.mjs';

const CODE_PATTERNS = [
  { code: 'ccc', re: /(?:ประมวลกฎหมายแพ่งและพาณิชย์|ป\.พ\.พ\.?)/ },
  { code: 'pc', re: /(?:ประมวลกฎหมายอาญา|ป\.อ\.?)/ },
  { code: 'cpc', re: /(?:ประมวลกฎหมายวิธีพิจารณาความแพ่ง|ป\.วิ\.พ\.?)/ },
  { code: 'ccp', re: /(?:ประมวลกฎหมายวิธีพิจารณาความอาญา|ป\.วิ\.อ\.?)/ }
];

const COURSE_RULES = [
  { course: 'LAW1101', keywords: ['กฎหมายมหาชน', 'รัฐธรรมนูญ', 'ปกครอง', 'นิติรัฐ', 'นิติธรรม'] },
  { course: 'LAW1102', keywords: ['บุคคล', 'นิติบุคคล', 'ภูมิลำเนา', 'ผู้เยาว์', 'ไร้ความสามารถ', 'สาบสูญ'] },
  { course: 'LAW1103', keywords: ['นิติกรรม', 'สัญญา', 'โมฆะ', 'โมฆียะ', 'ฉ้อฉล', 'สำคัญผิด', 'อายุความ', 'คำเสนอ', 'คำสนอง'] },
  { course: 'LAW2101', keywords: ['ครอบครองปรปักษ์', 'กรรมสิทธิ์', 'ทรัพย์สิน', 'ภาระจำยอม', 'สิทธิอาศัย', 'โฉนด', 'ที่ดิน', 'ม.1382', 'มาตรา 1382'] },
  { course: 'LAW2102', keywords: ['ละเมิด', 'ผิดนัด', 'ค่าสินไหมทดแทน', 'เจ้าหนี้', 'ลูกหนี้', 'ชำระหนี้', 'ม.420', 'มาตรา 420'] },
  { course: 'LAW2103', keywords: ['เช่าซื้อ', 'ซื้อขาย', 'เช่าทรัพย์', 'กู้ยืม', 'ค้ำประกัน', 'จำนอง', 'จำนำ', 'ตัวแทน', 'ยานมาร์', 'รถยนต์'] },
  { course: 'LAW2105', keywords: ['หย่า', 'สมรส', 'สินสมรส', 'มรดก', 'พินัยกรรม', 'ผู้จัดการมรดก', 'รับรองบุตร', 'ค่าอุปการะเลี้ยงดู'] },
  { course: 'LAW2106', keywords: ['เจตนา', 'ประมาท', 'ป้องกัน', 'จำเป็น', 'พยายามกระทำความผิด', 'ตัวการ', 'ผู้สนับสนุน'] },
  { course: 'LAW3101', keywords: ['ลักทรัพย์', 'ยักยอก', 'ฉ้อโกง', 'ปลอมเอกสาร', 'ทำร้ายร่างกาย', 'ฆ่าผู้อื่น', 'หมิ่นประมาท', 'บุกรุก'] },
  { course: 'LAW3104', keywords: ['คำฟ้องแพ่ง', 'คำให้การ', 'ขาดนัด', 'อุทธรณ์แพ่ง', 'ฎีกาแพ่ง', 'ทุเลาการบังคับคดี', 'บังคับคดี', 'ไกล่เกลี่ย', 'ค่าฤชาธรรมเนียม'] },
  { course: 'LAW3105', keywords: ['หมายจับ', 'หมายค้น', 'ประกันตัว', 'ปล่อยชั่วคราว', 'ฟ้องอาญา', 'ไต่สวนมูลฟ้อง', 'สืบพยาน', 'ตั้งทนายขอแรง'] }
];

/**
 * Classify Thai legal document type from file name and text.
 */
export function classifyDocType(fileName = '', text = '') {
  const sample = `${fileName} ${text.slice(0, 600)}`;
  if (/อุทธรณ์/.test(sample)) return 'อุทธรณ์';
  if (/ฎีกา|คำพิพากษาศาลฎีกา/.test(sample)) {
    return /คำพิพากษา/.test(sample) ? 'คำพิพากษา' : 'ฎีกา';
  }
  if (/คำพิพากษา/.test(sample)) return 'คำพิพากษา';
  if (/คำให้การ/.test(sample)) return 'คำให้การ';
  if (/คำฟ้อง|ฟ้อง/.test(sample)) return 'คำฟ้อง';
  if (/คำร้อง|คำแถลง|คำขอ/.test(sample)) return 'คำร้อง';
  if (/สัญญา|บันทึกข้อตกลง|หนังสือมอบอำนาจ/.test(sample)) return 'สัญญา/หนังสือ';
  return 'เอกสารคดีอื่น ๆ';
}

/**
 * Extract canonical section citations (e.g. ccc-420, ccc-1382, pc-334).
 */
export function extractSectionCitations(text = '') {
  const norm = thaiToArabic(text);
  const found = new Set();

  // 1. Explicit code + section(s)
  const explicitRe =
    /(ประมวลกฎหมายแพ่งและพาณิชย์|ป\.พ\.พ\.?|ประมวลกฎหมายอาญา|ป\.อ\.?|ประมวลกฎหมายวิธีพิจารณาความแพ่ง|ป\.วิ\.พ\.?|ประมวลกฎหมายวิธีพิจารณาความอาญา|ป\.วิ\.อ\.?)\s*(?:บรรพ\s*\d+\s*)?(?:มาตรา|ม\.)\s*([0-9]+(?:\/[0-9]+)?(?:\s*(?:ทวิ|ตรี|จัตวา))?(?:\s*(?:,|และ|ถึง|-)\s*(?:มาตรา|ม\.)?\s*[0-9]+(?:\/[0-9]+)?)*)/g;

  for (const m of norm.matchAll(explicitRe)) {
    const codeLabel = m[1];
    const codeObj = CODE_PATTERNS.find((c) => c.re.test(codeLabel));
    if (!codeObj) continue;
    const nums = m[2].match(/[0-9]+(?:\/[0-9]+)?/g) || [];
    for (const num of nums) {
      const n = parseInt(num, 10);
      if (n >= 1 && n <= 2000) {
        found.add(`${codeObj.code}-${num}`);
      }
    }
  }

  // 2. Infer context code if document clearly belongs to civil or criminal
  let defaultCode = 'ccc';
  if (/ป\.วิ\.อ\.|วิธีพิจารณาความอาญา/.test(norm)) defaultCode = 'ccp';
  else if (/ป\.วิ\.พ\.|วิธีพิจารณาความแพ่ง/.test(norm)) defaultCode = 'cpc';
  else if (/ประมวลกฎหมายอาญา|ป\.อ\.|จำคุก|ปรับ/.test(norm)) defaultCode = 'pc';

  const standaloneRe = /(?:ตาม|แห่ง|ประกอบ)?(?:มาตรา|ม\.)\s*([0-9]{1,4}(?:\/[0-9]+)?)/g;
  for (const m of norm.matchAll(standaloneRe)) {
    const num = m[1];
    const n = parseInt(num, 10);
    if (n >= 1 && n <= 1900) {
      // Only add if no explicit code already captured this exact section number
      const alreadyHas = [...found].some((id) => id.endsWith(`-${num}`));
      if (!alreadyHas) {
        found.add(`${defaultCode}-${num}`);
      }
    }
  }

  return [...found].slice(0, 40);
}

/**
 * Map a document to RU Pre-Degree course codes.
 */
export function mapToRUCourses(fileName = '', text = '', sectionIds = []) {
  const sample = `${fileName}\n${text.slice(0, 4000)}`;
  const courses = new Set();

  for (const rule of COURSE_RULES) {
    if (rule.keywords.some((kw) => sample.includes(kw))) {
      courses.add(rule.course);
    }
  }

  for (const id of sectionIds) {
    const [code, secStr] = id.split('-');
    const sec = parseInt(secStr, 10);
    if (code === 'ccc') {
      if (sec >= 15 && sec <= 148) courses.add('LAW1102');
      else if (sec >= 149 && sec <= 193) courses.add('LAW1103');
      else if (sec >= 194 && sec <= 452) courses.add('LAW2102');
      else if (sec >= 453 && sec <= 1011) courses.add('LAW2103');
      else if (sec >= 1012 && sec <= 1297) courses.add('LAW2104');
      else if (sec >= 1298 && sec <= 1434) courses.add('LAW2101');
      else if (sec >= 1435 && sec <= 1755) courses.add('LAW2105');
    } else if (code === 'pc') {
      if (sec >= 1 && sec <= 106) courses.add('LAW2106');
      else courses.add('LAW3101');
    } else if (code === 'cpc') {
      courses.add('LAW3104');
    } else if (code === 'ccp') {
      courses.add('LAW3105');
    }
  }

  if (courses.size === 0) {
    courses.add('LAW1102');
  }
  return [...courses];
}

/**
 * Extract up to 3 high-value legal reasoning excerpts from the redacted text.
 */
export function extractLegalExcerpts(redactedText = '') {
  const paras = redactedText
    .split(/\n+/)
    .map((p) => p.trim())
    .filter((p) => p.length >= 100 && p.length <= 900 && !p.startsWith('#'));

  const scored = paras.map((p) => {
    let score = 0;
    if (/มาตรา|ม\./.test(p)) score += 4;
    if (/พิเคราะห์|กล่าวคือ|อาศัยอำนาจ|ด้วยเหตุผลดังกล่าว|จึงขอประทานกราบเรียน/.test(p)) score += 3;
    if (/ละเมิด|ผิดนัด|ผิดสัญญา|ครอบครองปรปักษ์|ค่าเสียหาย|ค่าสินไหมทดแทน|ฟ้อง|อุทธรณ์|ฎีกา/.test(p)) score += 2;
    if (/จำเลย|โจทก์|ผู้ร้อง|ศาล/.test(p)) score += 1;
    // Penalize lines that are mostly underscores, dots, or table headers
    if ((p.match(/[._\-=]{4,}/g) || []).length > 2) score -= 5;
    return { p, score };
  });

  return scored
    .filter((x) => x.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.p);
}
