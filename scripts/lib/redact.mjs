const THAI_INITIALS = [
  'ก.', 'ข.', 'ค.', 'ง.', 'จ.', 'ฉ.', 'ช.', 'ซ.', 'ฌ.', 'ญ.',
  'ฎ.', 'ฏ.', 'ฐ.', 'ฑ.', 'ฒ.', 'ณ.', 'ด.', 'ต.', 'ถ.', 'ท.',
  'ธ.', 'น.', 'บ.', 'ป.', 'ผ.', 'ฝ.', 'พ.', 'ฟ.', 'ภ.', 'ม.',
  'ย.', 'ร.', 'ล.', 'ว.', 'ศ.', 'ษ.', 'ส.', 'ห.', 'ฬ.', 'อ.', 'ฮ.'
];

const PROTECTED_TERMS = [
  'ศาลแพ่ง', 'ศาลอาญา', 'ศาลฎีกา', 'ศาลอุทธรณ์', 'ศาลแขวง', 'ศาลจังหวัด',
  'ศาลปกครอง', 'ศาลแรงงาน', 'ศาลเยาวชน', 'ศาลล้มละลาย', 'ศาลภาษีอากร',
  'เจ้าพนักงาน', 'พนักงานสอบสวน', 'พนักงานอัยการ', 'นายทะเบียน', 'นายอำเภอ',
  'นายกรัฐมนตรี', 'ผู้พิพากษา', 'ผู้เสียหาย', 'ผู้ต้องหา', 'ผู้ร้อง', 'ผู้คัดค้าน',
  'ผู้ถูกกล่าวหา', 'ผู้รับมอบอำนาจ', 'จำเลย', 'โจทก์', 'พยาน', 'ทนายความ'
];

/**
 * Deterministic per-document PDPA / PII redactor for Thai legal documents.
 * Preserves legal terms, court names, and section numbers while replacing
 * personal identifiers with consistent anonymized placeholders.
 */
export function redactPII(text = '') {
  if (!text) return '';

  const nameMap = new Map();
  let personIdx = 0;

  function getPlaceholder(title, fullName) {
    const key = fullName.trim();
    if (nameMap.has(key)) return nameMap.get(key);
    const letter = THAI_INITIALS[personIdx % THAI_INITIALS.length];
    const suffix = personIdx >= THAI_INITIALS.length ? `(${Math.floor(personIdx / THAI_INITIALS.length) + 1})` : '';
    personIdx++;
    const normalizedTitle =
      title === 'น.ส.' || title === 'นางสาว'
        ? 'นางสาว'
        : title === 'นาย' || title === 'นาง' || title === 'ด.ช.' || title === 'ด.ญ.'
          ? title
          : 'คุณ';
    const placeholder = `${normalizedTitle} ${letter}${suffix}`;
    nameMap.set(key, placeholder);
    return placeholder;
  }

  let out = String(text);

  // 0. ชุดตัวเลขยาวตั้งแต่ 14 หลักติดกัน (เช่น รหัสรายการในชื่อไฟล์สกัดเอกสาร) ไม่ใช่เนื้อหาคดี
  out = out.replace(/(?<!\d)\d{14,}(?!\d)/g, '[เลขเอกสาร]');

  // 1. Thai 13-digit national IDs (formatted or plain)
  out = out.replace(/(?<!\d)(?:\d[\s-]?){12}\d(?!\d)/g, (m) => {
    const digits = m.replace(/[\s-]/g, '');
    if (digits.length === 13) return '[เลขบัตรประชาชน]';
    return m;
  });
  out = out.replace(/(?<!\d)[๐-๙]{13}(?![๐-๙])/g, '[เลขบัตรประชาชน]');

  // 2. Email addresses
  out = out.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[อีเมล]');

  // 3. Thai phone numbers (mobile 06/08/09 and landline 02-07)
  out = out.replace(/(?<!\d)(?:0[689]\d[\s-]?\d{3}[\s-]?\d{4}|0[2-7]\d[\s-]?\d{3}[\s-]?\d{3,4})(?!\d)/g, '[เบอร์โทรศัพท์]');

  // 4. Bank account numbers near banking keywords
  out = out.replace(
    /(บัญชี(?:เงินฝาก)?(?:เลขที่)?\s*(?:ธนาคาร[^\s\n]{2,25}\s*)?(?:เลขที่\s*)?)([0-9๐-๙][0-9๐-๙\s-]{8,15}[0-9๐-๙])/g,
    '$1[เลขบัญชีธนาคาร]'
  );

  // 5. Case numbers (ดำ / แดง / ผบE / อท และรูปแบบมีจุด เช่น ผบ.123/2569, คพ.45/2567)
  out = out.replace(/(คดีหมายเลขดำ(?:ที่)?\s*)[^\s\n,)]+/g, '$1[เลขคดีดำ]');
  out = out.replace(/(คดีหมายเลขแดง(?:ที่)?\s*)[^\s\n,)]+/g, '$1[เลขคดีแดง]');
  out = out.replace(
    /(เลขคดี(?:ที่)?[\s_]*(?:ดำ|แดง)?[\s_]*)(?:ผบ\.?E?|อท\.?|คพ\.?|คป\.?|พ\.|อ\.|ม\.|ล\.|ท\.)[\s_]*[0-9๐-๙]{1,6}[\s_]*[/-][\s_]*[0-9๐-๙]{2,4}/g,
    '$1[เลขคดี]'
  );
  // รหัสรหัสคดีหลายตัวอักษร (ผบE/อท/คพ/คป) อนุญาตให้ติดอักษรไทยข้างหน้าได้ (เช่น "คดีผบE 1917-69")
  out = out.replace(
    /(^|[\s_(]|[ก-ฮ])(?:ผบ\.?E?|อท\.?|คพ\.?|คป\.?)[\s_]*[0-9๐-๙]{1,6}[\s_]*[/-][\s_]*[0-9๐-๙]{2,4}/g,
    '$1[เลขคดี]'
  );
  // รหัสตัวอักษรเดียว (พ./อ./ม./ล./ท.) ต้องมีวรรคตอนนำหน้าเพื่อลดผลบวกเท็จ
  out = out.replace(
    /(^|[\s_(])(?:พ\.|อ\.|ม\.|ล\.|ท\.)[\s_]*[0-9๐-๙]{1,6}[\s_]*[/-][\s_]*[0-9๐-๙]{2,4}/g,
    '$1[เลขคดี]'
  );
  // เลขที่ดิน (โฉนด) — ระบุตัวเจ้าของที่ดินได้ทางอ้อม
  out = out.replace(
    /((?:โฉนด(?:ที่ดิน)?(?:เลขที่)?|ที่ดินเลขที่|เลขที่โฉนด)\s*)(?:น\.?ส\.?\s*[๐-๙0-9]+[กขคง]?[\s,]*)*[0-9๐-๙]{1,7}(?:\s*[/-]\s*[0-9๐-๙]{1,6})?/g,
    '$1[เลขที่ดิน]'
  );

  // 6. Specific house numbers / addresses
  out = out.replace(
    /(?:บ้านเลขที่|อยู่บ้านเลขที่|ตั้งอยู่เลขที่|สำนักงานตั้งอยู่เลขที่)\s*[0-9๐-๙]+(?:\/[0-9๐-๙]+)?(?:\s+หมู่(?:ที่)?\s*[0-9๐-๙]+)?(?:\s+ตรอก\/ซอย[^\n,]{1,30}|\s+ซอย[^\n,]{1,30})?(?:\s+ถนน[^\n,]{1,30})?/g,
    'อยู่บ้านเลขที่ [ที่อยู่]'
  );

  // 7. Personal names following Thai honorifics/titles
  // คำไทยในเอกสารมักติดกันโดยไม่มีวรรคตอน (ระหว่างนายสมชาย) ชื่อสกุลขึ้นต้นด้วยสระ
  // (ใจดี, ไชย, โพธิ์ทอง) ก็พบบ่อย — ใช้ช่วงอักษรไทยทั้งบล็อกและ lookbehind กัน "ทนาย"
  const WORD = '[\\u0E01-\\u0E4E]';
  const nameRegex = new RegExp(
    `(?<!ท)(นาย|นางสาว|นาง|น\\.ส\\.|ด\\.ช\\.|ด\\.ญ\\.|ว่าที่ร้อยตรี|พ\\.ต\\.ท\\.|ร\\.ต\\.อ\\.|พ\\.ต\\.อ\\.)\\s*(${WORD}{2,25})(?:\\s+(${WORD}{2,28}))?`,
    'g'
  );
  out = out.replace(nameRegex, (full, title, first, last) => {
    const combined = `${title}${first}`;
    if (PROTECTED_TERMS.some((term) => combined.startsWith(term) || first.startsWith(term))) {
      return full;
    }
    // Skip common non-name nouns after นาย/นาง e.g. "นายจ้าง", "นายหน้า", "นางแบบ"
    if (/^(?:จ้าง|หน้า|ทุน|ประกัน|แบบ|สาว|ทะเบียน|อำเภอ|จังหวัด|กรัฐมนตรี)/.test(first)) {
      return full;
    }
    // Skip grammatical/function words that follow นาย/นาง only as part of normal sentences
    if (/^(?:ที่|ซึ่ง|และ|หรือ|ว่า|เป็น|มี|ไม่|จะ|ต้อง|ได้|ให้|ของ|ใน|ตาม|โดย|จาก|กับ|เพื่อ|แต่|เมื่อ|หาก|จึง|อัน|แก่|ต่อ|ทั้ง|อีก|ยัง|ก็|ย่อม|หา|มิ)/.test(first)) {
      return full;
    }
    const personKey = last ? `${first} ${last}` : first;
    return getPlaceholder(title, personKey);
  });

  // 7ก. ชื่อทนายความ: "ทนาย กชพล ศรีลับศรี" / "ทนายเกษม" (ไม่รวมคำทั่วไปเช่น ทนายความ ทนายโจทก์)
  const LAWYER_STOPWORDS = new Set([
    'ความ', 'โจทก์', 'จำเลย', 'ใบอนุญาต', 'ขอแรง', 'คุณ', 'ประจำ', 'ต่าง', 'แก้ต่าง',
    'ว่า', 'ได้', 'ซึ่ง', 'และ', 'หรือ', 'ต้อง', 'จะ', 'ให้', 'เป็น', 'มี', 'ไม่', 'ฝ่าย',
    'อีก', 'ทั้ง', 'คน', 'กับ', 'ใน', 'ตาม', 'โดย', 'จาก', 'เพื่อ', 'ของ', 'ที่', 'นี้',
    'นั้น', 'ผู้', 'ฟ้อง', 'เพิกถอน', 'ยื่น', 'ร้อง', 'กล่าว', 'ขอ', 'คดี', 'ลงชื่อ'
  ]);
  const isLawyerStopword = (w) =>
    !w ||
    LAWYER_STOPWORDS.has(w) ||
    /^(?:ความ|โจทก์|จำเลย|ใบอนุญาต|ขอแรง|คุณ|ประจำ|ต่าง|แก้ต่าง|ว่า|ได้|ซึ่ง|และ|หรือ|ต้อง|จะ|ให้|เป็น|มี|ไม่|ฝ่าย|อีก|ทั้ง|คน|กับ|ใน|ตาม|โดย|จาก|เพื่อ|ของ|ที่|นี้|นั้น|ผู้|ฟ้อง|เพิกถอน|ยื่น|ร้อง|กล่าว|ขอ|คดี)/.test(w);
  out = out.replace(
    new RegExp(
      `ทนาย(?:ความ)?(\\s*)(?:(?:ท|ด|น\\.ส|ด\\.ช|ด\\.ญ)\\.?\\s+)?(${WORD}{2,20})(?:(\\s+)(${WORD}{2,20}))?(?=\\s|$|[.,)\\-])`,
      'g'
    ),
    (full, gap, first, gap2, last, offset, whole) => {
      // ไม่แตะคำประสมที่มี "ทนาย" ต่อท้ายคำอื่น เช่น ค่าทนายความ, ใบแต่งทนายความ
      // เว้นแต่เป็นรูปแบบ "คดีทนาย<ชื่อ>" / "แต่งทนาย<ชื่อ>" ที่พบบ่อยในชื่อเอกสาร
      const before = whole.slice(Math.max(0, offset - 4), offset);
      if (/[\u0E01-\u0E4E]$/.test(before) && !/(?:คดี|แต่ง)$/.test(before)) return full;
      if (isLawyerStopword(first)) return full;
      if (last && isLawyerStopword(last)) {
        return `ทนายความ${gap || ' '}${getPlaceholder('คุณ', first)}${gap2}${last}`;
      }
      const personKey = last ? `${first} ${last}` : first;
      return `ทนายความ${gap || ' '}${getPlaceholder('คุณ', personKey)}`;
    }
  );

  // 7ข. ลายเซ็นท้ายย่อหน้า และชื่อบุคคลที่ระบุด้วยคำว่า "ชื่อ" อย่างชัดเจน
  // สำคัญ: ห้ามเดาชื่อจาก "โจทก์/จำเลย + คำไทย 2 คำ" ทั่วไป เพราะจะไปตัดข้อความกฎหมาย
  // เช่น "โจทก์ฟ้องว่า เมื่อระหว่างวันที่..." หรือ "จำเลยให้การว่า..." จนตัวบทเสียหาย
  const NAME_STOPWORDS = new Set([
    'ฟ้อง', 'ร้อง', 'ขอ', 'กล่าว', 'ให้', 'นำ', 'อ้าง', 'ยื่น', 'เสนอ', 'บรรยาย', 'เป็น', 'มี', 'ได้',
    'ว่า', 'และ', 'ใน', 'ต่อ', 'โดย', 'ตาม', 'จึง', 'แต่', 'เมื่อ', 'หาก', 'คดี', 'เรื่อง', 'ศาล',
    'โจทก์', 'จำเลย', 'ผู้', 'การ', 'ที่', 'นั้น', 'นี้', 'แล้ว', 'อีก', 'จะ', 'ต้อง', 'ไม่', 'เคย',
    'อยู่', 'ไป', 'มา', 'ถึง', 'จาก', 'กับ', 'เพื่อ', 'คุณ', 'ลงชื่อ'
  ]);
  const isUsableNamePart = (w) => {
    if (!w || w.length < 2) return false;
    if (NAME_STOPWORDS.has(w)) return false;
    if (PROTECTED_TERMS.some((t) => w.startsWith(t))) return false;
    if (
      /^(?:ฟ้อง|ร้อง|ขอ|กล่าว|ให้|นำ|อ้าง|ยื่น|เสนอ|บรรยาย|เป็น|มี|ได้|ว่า|และ|หรือ|ใน|ต่อ|โดย|ตาม|จึง|แต่|เมื่อ|หาก|คดี|เรื่อง|ศาล|โจทก์|จำเลย|ผู้|การ|ที่|นั้น|นี้|แล้ว|อีก|จะ|ต้อง|ไม่|เคย|อยู่|ไป|มา|ถึง|จาก|กับ|เพื่อ|คุณ|ลงชื่อ|ระหว่าง|วันที่|ขณะ|ซึ่ง|อัน|แก่|ทั้ง|ย่อม|มิ|หา)/.test(
        w
      )
    ) {
      return false;
    }
    if (/(?:ว่า|การ|ที่|ของ|ใน|และ|หรือ|ไม่|ได้|ให้|เป็น|มี|จะ|ต้อง|ซึ่ง|อัน|แก่|ต่อ|โดย|ตาม|จาก|กับ|เพื่อ|เมื่อ|หาก|จึง|แต่)/.test(w)) {
      return false;
    }
    return true;
  };

  // ลายเซ็นต้องทำงานก่อน pattern ป้ายคำนำหน้า
  out = out.replace(
    new RegExp(`ลงชื่อ\\s*(${WORD}{2,18})\\s+(${WORD}{2,18})(\\s+)(ผู้พิพากษา|พยาน|โจทก์|จำเลย|ทนายความ)`, 'g'),
    (full, first, last, gap, role) => {
      if (!isUsableNamePart(first) || !isUsableNamePart(last)) return full;
      return `ลงชื่อ ${getPlaceholder('คุณ', `${first} ${last}`)}${gap}${role}`;
    }
  );

  out = out.replace(
    new RegExp(`^\\s*(${WORD}{2,18})\\s+(${WORD}{2,18})(\\s*\\n\\s*)(ผู้พิพากษา|พยาน|โจทก์|จำเลย|ทนายความ)`, 'gm'),
    (full, first, last, gap, role) => {
      if (!isUsableNamePart(first) || !isUsableNamePart(last)) return full;
      return `${getPlaceholder('คุณ', `${first} ${last}`)}${gap}${role}`;
    }
  );

  // ระบุชื่ออย่างชัดเจนเท่านั้น: "โจทก์ที่ 1 ชื่อ สมชาย ใจดี"
  out = out.replace(
    new RegExp(
      `(โจทก์|จำเลย|ผู้เสียหาย|ผู้ร้อง|ผู้คัดค้าน|พยาน(?:ปากที่\\s*\\d+|ปากเอก)?|ทนายความ|ผู้พิพากษา)(ที่\\s*\\d+)?\\s*ชื่อ\\s+(${WORD}{2,18})\\s+(${WORD}{2,18})`,
      'g'
    ),
    (full, label, ordinal, first, last) => {
      if (!isUsableNamePart(first) || !isUsableNamePart(last)) return full;
      return `${label}${ordinal || ''} ชื่อ ${getPlaceholder('คุณ', `${first} ${last}`)}`;
    }
  );

  // 8. Company names (บริษัท ... จำกัด) -> anonymized placeholder
  let companyIdx = 0;
  const companyMap = new Map();
  out = out.replace(/บริษัท\s*([ก-ฮa-zA-Z0-9][^\n]{2,45}?)\s*จำกัด(?:\s*\(มหาชน\))?/g, (full, cname) => {
    const key = cname.trim();
    // ไม่แตะถ้อยคำทั่วไปในตัวบท เช่น "บริษัทมหาชนจำกัด" และ placeholder เดิม "บริษัท ก. จำกัด"
    if (/^(?:มหาชน|จำกัด|[ก-ฮ]\.(?:\(\d+\))?)$/.test(key)) return full;
    if (!companyMap.has(key)) {
      const letter = THAI_INITIALS[companyIdx % THAI_INITIALS.length];
      companyIdx++;
      companyMap.set(key, `บริษัท ${letter} จำกัด`);
    }
    return companyMap.get(key);
  });

  return out;
}

/**
 * ปกปิด PII สำหรับ "ชื่อเรื่อง/ชื่อเอกสาร" โดยเฉพาะ:
 * ครอบคลุมชื่อเล่นที่ไม่มีคำนำหน้าและคำนำหน้า "คุณ" ที่พบบ่อยในชื่อไฟล์คดี
 * (ใช้เฉพาะ metadata ชื่อเรื่อง ไม่ใช้กับเนื้อหาตัวบท)
 */
export function redactCaseTitle(title = '') {
  return redactPII(String(title))
    .replace(/คุณ\s*[ก-๙]{2,20}/g, 'คุณ ก.')
    .replace(/(?:บัวทอง|สุวิทย์|ไกรสร)/g, 'ก.');
}
