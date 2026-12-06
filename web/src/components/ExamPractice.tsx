import { useEffect, useState } from 'react';
import { Eye, EyeOff, RefreshCw, Sparkles, CheckCircle2, FileEdit, Wand2 } from 'lucide-react';
import type { CaseEntry, LawSection, RUCourse } from '../types';
import { db } from '../lib/db';
import { loadCasesIndex, loadSectionById } from '../lib/dataLoader';
import { DekaQuestionGenerator } from './DekaQuestionGenerator';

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
  const [mode, setMode] = useState<'generator' | 'cloze' | 'irac'>('generator');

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
      .then((list) => setCases(list.filter((c) => c.excerpts.length > 0 && c.sections.length > 0).slice(0, 60)))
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
        out = out.replaceAll(term, ' [ ██████ ] ');
      }
    }
    if (out === text) {
      // Mask every 5th Thai word if no preset keyword matched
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
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-200/70 dark:bg-slate-800 p-1">
        <button
          onClick={() => setMode('generator')}
          className={`flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-bold transition ${
            mode === 'generator'
              ? 'bg-white dark:bg-slate-900 text-blue-900 dark:text-blue-300 shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Wand2 className="w-3.5 h-3.5" />
          สร้างโจทย์ฎีกา
        </button>
        <button
          onClick={() => setMode('cloze')}
          className={`flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-bold transition ${
            mode === 'cloze'
              ? 'bg-white dark:bg-slate-900 text-blue-900 dark:text-blue-300 shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          ท่องตัวบท
        </button>
        <button
          onClick={() => setMode('irac')}
          className={`flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-bold transition ${
            mode === 'irac'
              ? 'bg-white dark:bg-slate-900 text-blue-900 dark:text-blue-300 shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <FileEdit className="w-3.5 h-3.5" />
          ฝึกจากคลังคดี
        </button>
      </div>

      {mode === 'generator' ? (
        <DekaQuestionGenerator
          courses={courses}
          initialSectionId={initialSectionId}
          onClearInitialSection={onClearInitialSection}
          onOpenSection={onOpenSection}
          onMasteryChange={onMasteryChange}
        />
      ) : mode === 'cloze' ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-blue-700 dark:text-blue-300">
              {currentSec ? `${currentSec.code.toUpperCase()} • มาตรา ${currentSec.section}` : 'กำลังโหลด...'}
            </span>
            <button
              onClick={() => setClozeIdx((i) => i + 1)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-blue-700"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              เปลี่ยนมาตรา
            </button>
          </div>

          {currentSec && (
            <>
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/70 p-4 text-sm leading-relaxed text-slate-900 dark:text-slate-100 whitespace-pre-line">
                {revealed ? currentSec.text : buildMaskedText(currentSec.text)}
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => setRevealed((r) => !r)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-600 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200"
                >
                  {revealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  {revealed ? 'ซ่อนคำตอบ' : 'เฉลยตัวบทเต็ม'}
                </button>
                <button
                  onClick={markRemembered}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  จำได้แล้ว → ถัดไป
                </button>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {currentCase && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                  โจทย์จากงานคดี ({currentCase.docType})
                </span>
                <button
                  onClick={() => setCaseIdx((i) => (i + 1) % Math.max(1, cases.length))}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-300"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  เปลี่ยนข้อเท็จจริง
                </button>
              </div>

              <h4 className="text-sm font-bold text-slate-900 dark:text-white">{currentCase.title}</h4>
              <p className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl leading-relaxed">
                {currentCase.summary}
              </p>

              <div className="space-y-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    1. วางหลักกฎหมาย (อ้างมาตราและสาระสำคัญ)
                  </label>
                  <textarea
                    rows={2}
                    value={rule}
                    onChange={(e) => setRule(e.target.value)}
                    placeholder="เช่น ตาม ป.พ.พ. มาตรา ... บัญญัติว่า..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    2. วินิจฉัย / ปรับบท (นำข้อเท็จจริงเข้าสู่องค์ประกอบมาตรา)
                  </label>
                  <textarea
                    rows={3}
                    value={application}
                    onChange={(e) => setApplication(e.target.value)}
                    placeholder="ปรับข้อเท็จจริงตามกรณีศึกษา..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    3. สรุป (ผลทางกฎหมาย)
                  </label>
                  <textarea
                    rows={2}
                    value={conclusion}
                    onChange={(e) => setConclusion(e.target.value)}
                    placeholder="ดังนั้น จึงมีสิทธิ/ต้องรับผิด..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-xs"
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={saveIracDraft}
                  className="flex-1 rounded-xl bg-blue-900 py-2.5 text-xs font-bold text-white"
                >
                  {draftSaved ? 'บันทึกฉบับร่างแล้ว ✓' : 'บันทึกลงเครื่อง'}
                </button>
                <button
                  onClick={() => setShowAnswer((s) => !s)}
                  className="flex-1 rounded-xl border border-amber-400 bg-amber-50 dark:bg-amber-900/30 py-2.5 text-xs font-bold text-amber-900 dark:text-amber-200"
                >
                  {showAnswer ? 'ซ่อนแนวคำตอบคดีจริง' : 'เทียบกับสำนวนคดีจริง'}
                </button>
              </div>

              {showAnswer && (
                <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-3 space-y-2">
                  <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    มาตราที่อ้างในคดีจริง:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {currentCase.sections.map((secId) => (
                      <button
                        key={secId}
                        onClick={() => onOpenSection(secId)}
                        className="px-2 py-1 rounded-lg bg-white dark:bg-slate-800 text-[11px] font-bold text-blue-800 dark:text-blue-300 border border-emerald-300 dark:border-emerald-700"
                      >
                        {secId.replace('-', ' ม.')}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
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
