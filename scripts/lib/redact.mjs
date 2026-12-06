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

  // 5. Case numbers (ดำ / แดง / ผบE / อท)
  out = out.replace(/(คดีหมายเลขดำ(?:ที่)?\s*)[^\s\n,)]+/g, '$1[เลขคดีดำ]');
  out = out.replace(/(คดีหมายเลขแดง(?:ที่)?\s*)[^\s\n,)]+/g, '$1[เลขคดีแดง]');
  out = out.replace(/\b(?:ผบE?|อท|พ|อ|ม|ล)\s*[0-9๐-๙]{2,6}\s*[/-]\s*[0-9๐-๙]{2,4}\b/g, '[เลขคดี]');

  // 6. Specific house numbers / addresses
  out = out.replace(
    /(?:บ้านเลขที่|อยู่บ้านเลขที่|ตั้งอยู่เลขที่|สำนักงานตั้งอยู่เลขที่)\s*[0-9๐-๙]+(?:\/[0-9๐-๙]+)?(?:\s+หมู่(?:ที่)?\s*[0-9๐-๙]+)?(?:\s+ตรอก\/ซอย[^\n,]{1,30}|\s+ซอย[^\n,]{1,30})?(?:\s+ถนน[^\n,]{1,30})?/g,
    'อยู่บ้านเลขที่ [ที่อยู่]'
  );

  // 7. Personal names following Thai honorifics/titles
  // Match title + 2 Thai words (first name + last name), avoiding protected court/legal terms.
  const nameRegex = /(^|[\s(])(นาย|นางสาว|นาง|น\.ส\.|ด\.ช\.|ด\.ญ\.|ว่าที่ร้อยตรี|พ\.ต\.ท\.|ร\.ต\.อ\.|พ\.ต\.อ\.)\s*([ก-ฮ][ก-ฮะ-์]{1,25})(?:\s+([ก-ฮ][ก-ฮะ-์]{1,28}))?/g;
  out = out.replace(nameRegex, (full, prefix, title, first, last) => {
    const combined = `${title}${first}`;
    if (PROTECTED_TERMS.some((term) => combined.startsWith(term) || first.startsWith(term))) {
      return full;
    }
    // Skip common non-name nouns after นาย/นาง e.g. "นายจ้าง", "นายหน้า", "นางแบบ"
    if (/^(จ้าง|หน้า|ทุน|ประกัน|แบบ|สาว)/.test(first) && !last) {
      return full;
    }
    const personKey = last ? `${first} ${last}` : first;
    return `${prefix}${getPlaceholder(title, personKey)}`;
  });

  // 8. Company names (บริษัท ... จำกัด) -> anonymized placeholder
  let companyIdx = 0;
  const companyMap = new Map();
  out = out.replace(/บริษัท\s+([ก-ฮa-zA-Z0-9][^\n]{2,45}?)\s+จำกัด(?:\s*\(มหาชน\))?/g, (full, cname) => {
    const key = cname.trim();
    if (!companyMap.has(key)) {
      const letter = THAI_INITIALS[companyIdx % THAI_INITIALS.length];
      companyIdx++;
      companyMap.set(key, `บริษัท ${letter} จำกัด`);
    }
    return companyMap.get(key);
  });

  return out;
}
