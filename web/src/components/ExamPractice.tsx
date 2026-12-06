import { useEffect, useState } from 'react';
import { Check, Eye, EyeOff, RefreshCw } from 'lucide-react';
import type { CaseEntry, LawSection, RUCourse } from '../types';
import { db } from '../lib/db';
import { loadCasesIndex, loadSectionById } from '../lib/dataLoader';
import { DekaQuestionGenerator } from './DekaQuestionGenerator';
import { WritingTutor } from './WritingTutor';

interface ExamPracticeProps {
  courses: RUCourse[];
  initialSectionId?: string | null;
  onClearInitialSection?: () => void;
  onMasteryChange: () => void;
  onOpenSection: (sectionId: string) => void;
}

const KEY_LEGAL_TERMS = [
  'โดยความสงบ',
  'โดยเปิดเผย',
  'ด้วยเจตนาเป็นเจ้าของ',
  'จงใจหรือประมาทเลินเล่อ',
  'โดยผิดกฎหมาย',
  'ค่าสินไหมทดแทน',
  'โมฆะ',
  'โมฆียะ',
  'โดยสุจริต',
  'โดยทุจริต',
  'เจตนาลวง',
  'นิติกรรมอำพราง',
  'ผิดนัด',
  'สิทธิเรียกร้อง',
  'อายุความ'
];

export function ExamPractice({
  courses,
  initialSectionId,
  onClearInitialSection,
  onMasteryChange,
  onOpenSection
}: ExamPracticeProps) {
  const [mode, setMode] = useState<'generator' | 'writing' | 'cloze' | 'irac'>('generator');

  useEffect(() => {
    if (initialSectionId) setMode('generator');
  }, [initialSectionId]);

  // Cloze state
  const allHot = courses.flatMap((c) => c.hotSections);
  const [clozeIdx, setClozeIdx] = useState(0);
  const [currentSec, setCurrentSec] = useState<LawSection | null>(null);
  const [revealed, setRevealed] = useState(false);

  // IRAC state
  const [cases, setCases] = useState<CaseEntry[]>([]);
  const [caseIdx, setCaseIdx] = useState(0);
  const [rule, setRule] = useState('');
  const [application, setApplication] = useState('');
  const [conclusion, setConclusion] = useState('');
  const [showAnswer, setShowAnswer] = useState(false);
  const [draftSaved, setDraftSaved] = useState(false);

  useEffect(() => {
    const id = allHot[clozeIdx % Math.max(1, allHot.length)];
    if (!id) return;
    setRevealed(false);
    loadSectionById(id).then(setCurrentSec).catch(console.error);
  }, [clozeIdx, courses]);

  useEffect(() => {
    loadCasesIndex()
      .then((list) =>
        setCases(list.filter((c) => c.excerpts.length > 0 && c.sections.length > 0).slice(0, 60))
      )
      .catch(console.error);
  }, []);

  const currentCase = cases[caseIdx] || null;

  useEffect(() => {
    if (!currentCase) return;
    setShowAnswer(false);
    db.iracDrafts.get(currentCase.id).then((d) => {
      setRule(d?.rule || '');
      setApplication(d?.application || '');
      setConclusion(d?.conclusion || '');
    });
  }, [currentCase?.id]);

  function buildMaskedText(text: string): string {
    let out = text;
    for (const term of KEY_LEGAL_TERMS) {
      if (out.includes(term)) {
        out = out.replaceAll(term, ' [ ______ ] ');
      }
    }
    if (out === text) {
      const words = text.split(' ');
      out = words.map((w, i) => (i > 2 && i % 5 === 0 && w.length > 3 ? '[ ____ ]' : w)).join(' ');
    }
    return out;
  }

  async function markRemembered() {
    if (!currentSec) return;
    await db.studyProgress.put({
      sectionId: currentSec.id,
      mastery: 3,
      lastReviewedAt: Date.now()
    });
    onMasteryChange();
    setClozeIdx((i) => i + 1);
  }

  async function saveIracDraft() {
    if (!currentCase) return;
    await db.iracDrafts.put({
      caseId: currentCase.id,
      rule,
      application,
      conclusion,
      updatedAt: Date.now()
    });
    setDraftSaved(true);
    setTimeout(() => setDraftSaved(false), 1800);
  }

  return (
    <div className="space-y-4">
      {/* Minimal 4-way Mode Bar */}
      <div className="grid grid-cols-4 gap-1 rounded-lg bg-[#F3F1EC] dark:bg-[#222226] p-1">
        {[
          { key: 'generator', label: 'โจทย์ฎีกา' },
          { key: 'writing', label: 'ติวเขียนตอบ' },
          { key: 'cloze', label: 'ท่องตัวบท' },
          { key: 'irac', label: 'คลังคดี' }
        ].map((m) => (
          <button
            key={m.key}
            onClick={() => setMode(m.key as 'generator' | 'writing' | 'cloze' | 'irac')}
            className={`rounded-md py-2 text-[11px] font-semibold transition ${
              mode === m.key
                ? 'bg-white dark:bg-[#18181B] text-[#18181B] dark:text-[#F4F4F5]'
                : 'text-[#71717A] dark:text-[#A1A1AA]'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {mode === 'generator' ? (
        <DekaQuestionGenerator
          courses={courses}
          initialSectionId={initialSectionId}
          onClearInitialSection={onClearInitialSection}
          onOpenSection={onOpenSection}
          onMasteryChange={onMasteryChange}
        />
      ) : mode === 'writing' ? (
        <WritingTutor onOpenSection={onOpenSection} />
      ) : mode === 'cloze' ? (
        <div className="rounded-xl border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] p-4 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#8B1E24] dark:text-[#E06C75]">
              {currentSec ? `${currentSec.code.toUpperCase()} · มาตรา ${currentSec.section}` : 'กำลังโหลด...'}
            </span>
            <button
              onClick={() => setClozeIdx((i) => i + 1)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B]"
            >
              <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
              เปลี่ยนมาตรา
            </button>
          </div>

          {currentSec && (
            <>
              <div className="font-law border-l-2 border-[#8B1E24] dark:border-[#E06C75] pl-4 py-1 text-sm leading-[1.85] text-[#18181B] dark:text-[#F4F4F5] whitespace-pre-line">
                {revealed ? currentSec.text : buildMaskedText(currentSec.text)}
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => setRevealed((r) => !r)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5] dark:bg-[#222226] py-2.5 text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5]"
                >
                  {revealed ? <EyeOff className="w-4 h-4" strokeWidth={1.5} /> : <Eye className="w-4 h-4" strokeWidth={1.5} />}
                  {revealed ? 'ซ่อนคำตอบ' : 'เฉลยตัวบท'}
                </button>
                <button
                  onClick={markRemembered}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#18181B] dark:bg-[#F4F4F5] py-2.5 text-xs font-semibold text-white dark:text-[#111113]"
                >
                  <Check className="w-4 h-4" strokeWidth={1.5} />
                  จำได้แล้ว
                </button>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {currentCase && (
            <div className="rounded-xl border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] p-4 space-y-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-[#8B1E24] dark:text-[#E06C75]">
                  โจทย์จากงานคดี · {currentCase.docType}
                </span>
                <button
                  onClick={() => setCaseIdx((i) => (i + 1) % Math.max(1, cases.length))}
                  className="inline-flex items-center gap-1 font-medium text-[#52525B] dark:text-[#A1A1AA]"
                >
                  <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
                  เปลี่ยนข้อเท็จจริง
                </button>
              </div>

              <h4 className="text-sm font-bold text-[#18181B] dark:text-[#F4F4F5]">{currentCase.title}</h4>
              <p className="border-l-2 border-[#E6E3DC] dark:border-[#2A2A2F] pl-3 text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                {currentCase.summary}
              </p>

              <div className="space-y-2">
                <textarea
                  rows={2}
                  value={rule}
                  onChange={(e) => setRule(e.target.value)}
                  placeholder="1. วางหลักกฎหมาย (อ้างมาตราและสาระสำคัญ)..."
                  className="w-full rounded-lg border border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5] dark:bg-[#111113] p-2.5 text-xs focus:outline-none focus:border-[#8B1E24]"
                />
                <textarea
                  rows={3}
                  value={application}
                  onChange={(e) => setApplication(e.target.value)}
                  placeholder="2. วินิจฉัย / ปรับบท (นำข้อเท็จจริงเข้าสู่องค์ประกอบมาตรา)..."
                  className="w-full rounded-lg border border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5] dark:bg-[#111113] p-2.5 text-xs focus:outline-none focus:border-[#8B1E24]"
                />
                <textarea
                  rows={2}
                  value={conclusion}
                  onChange={(e) => setConclusion(e.target.value)}
                  placeholder="3. สรุปผลทางกฎหมาย..."
                  className="w-full rounded-lg border border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5] dark:bg-[#111113] p-2.5 text-xs focus:outline-none focus:border-[#8B1E24]"
                />
              </div>

              <div className="flex gap-2">
                <button
                  onClick={saveIracDraft}
                  className="flex-1 rounded-lg bg-[#18181B] dark:bg-[#F4F4F5] py-2.5 text-xs font-semibold text-white dark:text-[#111113]"
                >
                  {draftSaved ? 'บันทึกแล้ว' : 'บันทึกลงเครื่อง'}
                </button>
                <button
                  onClick={() => setShowAnswer((s) => !s)}
                  className="flex-1 rounded-lg border border-[#8B1E24]/30 bg-white dark:bg-[#18181B] py-2.5 text-xs font-semibold text-[#8B1E24] dark:text-[#E06C75]"
                >
                  {showAnswer ? 'ซ่อนแนวคำตอบ' : 'เทียบสำนวนคดีจริง'}
                </button>
              </div>

              {showAnswer && (
                <div className="border-t border-[#E6E3DC] dark:border-[#2A2A2F] pt-3 space-y-2">
                  <div className="text-[11px] font-semibold text-[#71717A]">มาตราที่อ้างในคดีจริง:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {currentCase.sections.map((secId) => (
                      <button
                        key={secId}
                        onClick={() => onOpenSection(secId)}
                        className="px-2 py-0.5 rounded-md border border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5] dark:bg-[#222226] text-[11px] font-medium text-[#18181B] dark:text-[#F4F4F5]"
                      >
                        {secId.replace('-', ' ม.')}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                    {currentCase.excerpts[0]}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
