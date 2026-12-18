/**
 * อ่านตัวบทออกเสียงด้วยกลไกเสียงของเบราว์เซอร์ (Web Speech API) ทั้งหมดในเครื่อง
 * ไม่มีการเรียกเครือข่ายหรือบริการอ่านเสียงภายนอก
 */
export function speechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeaking(): void {
  if (!speechSupported()) return;
  window.speechSynthesis.cancel();
}

/** เลือกเสียงภาษาไทยจากที่มีในเครื่อง (ถ้ามี) ไม่เช่นนั้นให้เบราว์เซอร์เลือกเองตาม lang */
function pickThaiVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang?.toLowerCase().startsWith('th')) ??
    voices.find((v) => /thai/i.test(v.name))
  );
}

/**
 * อ่านข้อความทีละวรรคต่อเนื่องกัน คืนค่า false ถ้าเบราว์เซอร์ไม่รองรับ
 * onDone ถูกเรียกเมื่ออ่านจบทุกวรรคหรือถูกหยุดกลางคัน
 */
export function speakThaiParagraphs(paragraphs: string[], onDone?: () => void): boolean {
  if (!speechSupported()) return false;
  const clean = paragraphs.map((p) => p.trim()).filter(Boolean);
  if (clean.length === 0) return false;

  stopSpeaking();
  const voice = pickThaiVoice();
  let remaining = clean.length;
  const finishOne = () => {
    remaining -= 1;
    if (remaining <= 0) onDone?.();
  };

  for (const text of clean) {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'th-TH';
    if (voice) utterance.voice = voice;
    utterance.rate = 1;
    utterance.onend = finishOne;
    utterance.onerror = finishOne;
    window.speechSynthesis.speak(utterance);
  }
  return true;
}
