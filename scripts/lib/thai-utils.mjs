const THAI_DIGITS = '๐๑๒๓๔๕๖๗๘๙';
const ARABIC_DIGITS = '0123456789';

/**
 * Convert Thai numerals (๐-๙) to Arabic numerals (0-9).
 */
export function thaiToArabic(str = '') {
  return String(str).replace(/[๐-๙]/g, (ch) => {
    const idx = THAI_DIGITS.indexOf(ch);
    return idx >= 0 ? ARABIC_DIGITS[idx] : ch;
  });
}

/**
 * Convert Arabic numerals (0-9) to Thai numerals (๐-๙).
 */
export function arabicToThai(str = '') {
  return String(str).replace(/[0-9]/g, (ch) => {
    const idx = ARABIC_DIGITS.indexOf(ch);
    return idx >= 0 ? THAI_DIGITS[idx] : ch;
  });
}

/**
 * Normalize Thai text: NFC normalization, remove zero-width chars,
 * normalize line endings and collapse excessive blank lines/spaces.
 */
export function normalizeThaiText(str = '') {
  return String(str)
    .normalize('NFC')
    .replace(/[\u200B-\u200D\uFEFF\u00A0]/g, ' ')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
