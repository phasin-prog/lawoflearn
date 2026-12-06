import { useEffect, useMemo, useState } from 'react';
import { Eye, EyeOff, RefreshCw } from 'lucide-react';
import type { CaseEntry, LawSection, RUCourse } from '../types';
import { db, recordStudyReview } from '../lib/db';
import { loadCasesIndex, loadSectionById } from '../lib/dataLoader';
import { formatSectionRef } from '../lib/lawLabels';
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

  const allHot = useMemo(() => [...new Set(courses.flatMap((c) => c.hotSections))], [courses]);
  const [dueQueue, setDueQueue] = useState<string[]>([]);
  const [clozeIdx, setClozeIdx] = useState(0);
  const [currentSec, setCurrentSec] = useState<LawSection | null>(null);
  const [revealed, setRevealed] = useState(false);

  const [cases, setCases] = useState<CaseEntry[]>([]);
  const [caseIdx, setCaseIdx] = useState(0);
  const [rule, setRule] = useState('');
  const [application, setApplication] = useState('');
  const [conclusion, setConclusion] = useState('');
  const [showAnswer, setShowAnswer] = useState(false);
  const [draftSaved, setDraftSaved] = useState(false);

  async function refreshDueQueue() {
    const now = Date.now();
    const progress = await db.studyProgress.toArray();
    const progMap = new Map(progress.map((p) => [p.sectionId, p]));
    const due = allHot.filter((id) => {
      const p = progMap.get(id);
      if (!p) return true;
      return (p.nextReviewAt ?? 0) <= now || p.mastery === 0;
    });
    setDueQueue(due.length > 0 ? due : allHot);
  }

  useEffect(() => {
    refreshDueQueue();
  }, [allHot]);

  useEffect(() => {
    const list = dueQueue.length > 0 ? dueQueue : allHot;
    const id = list[clozeIdx % Math.max(1, list.length)];
    if (!id) return;
    setRevealed(false);
    loadSectionById(id).then(setCurrentSec).catch(console.error);
  }, [clozeIdx, dueQueue, allHot]);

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

  async function handleSrsReview(quality: 'again' | 'good' | 'easy') {
    if (!currentSec) return;
    await recordStudyReview(currentSec.id, quality);
    onMasteryChange();
    await refreshDueQueue();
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
      <div role="tablist" aria-label="โหมดฝึกสอบ" className="grid grid-cols-4 gap-1 rounded-lg bg-subtle p-1">
        {[
          { key: 'generator', label: 'โจทย์ฎีกา' },
          { key: 'writing', label: 'ติวเขียนตอบ' },
          { key: 'cloze', label: 'ท่องตัวบท' },
          { key: 'irac', label: 'คลังคดี' }
        ].map((m) => (
          <button
            key={m.key}
            role="tab"
            aria-selected={mode === m.key}
            onClick={() => setMode(m.key as 'generator' | 'writing' | 'cloze' | 'irac')}
            className={`min-h-[36px] rounded-md py-2 text-[11px] font-semibold transition ${
              mode === m.key ? 'bg-surface text-ink' : 'text-ink-muted'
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
        <div className="rounded-xl border border-hairline bg-surface p-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-accent">
                {currentSec ? `${currentSec.code.toUpperCase()} · มาตรา ${currentSec.section}` : 'กำลังโหลด...'}
              </span>
              <span className="tabular-nums text-[11px] text-ink-muted">
                คิวทบทวน {dueQueue.length} มาตรา
              </span>
            </div>
            <button
              onClick={() => setClozeIdx((i) => i + 1)}
              className="min-h-[34px] inline-flex items-center gap-1 text-xs font-medium text-ink-secondary hover:text-ink"
            >
              <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
              ข้ามมาตรา
            </button>
          </div>

          {currentSec && (
            <>
              <div className="font-law border-l-2 border-accent pl-4 py-1 text-sm leading-[1.85] text-ink whitespace-pre-line">
                {revealed ? currentSec.text : buildMaskedText(currentSec.text)}
              </div>

              <button
                onClick={() => setRevealed((r) => !r)}
                className="min-h-[40px] w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-hairline bg-paper py-2.5 text-xs font-semibold text-ink"
              >
                {revealed ? <EyeOff className="w-4 h-4" strokeWidth={1.5} /> : <Eye className="w-4 h-4" strokeWidth={1.5} />}
                {revealed ? 'ซ่อนคำตอบ' : 'เฉลยตัวบทเต็ม'}
              </button>

              <div className="space-y-1.5 pt-1 border-t border-hairline">
                <div className="text-[11px] text-ink-muted">
                  ประเมินรอบทบทวน (Spaced Repetition):
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => handleSrsReview('again')}
                    className="min-h-[38px] rounded-lg border border-accent/30 bg-surface py-2 text-xs font-semibold text-accent"
                  >
                    ลืม (ทวนอีก)
                  </button>
                  <button
                    onClick={() => handleSrsReview('good')}
                    className="min-h-[38px] rounded-lg border border-hairline bg-paper py-2 text-xs font-semibold text-ink"
                  >
                    จำได้ (1–3 วัน)
                  </button>
                  <button
                    onClick={() => handleSrsReview('easy')}
                    className="min-h-[38px] rounded-lg bg-ink py-2 text-xs font-semibold text-paper"
                  >
                    แม่นแล้ว (7 วัน+)
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {currentCase && (
            <div className="rounded-xl border border-hairline bg-surface p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-accent">
                  โจทย์จากงานคดี · {currentCase.docType}
                </span>
                <button
                  onClick={() => setCaseIdx((i) => (i + 1) % Math.max(1, cases.length))}
                  className="min-h-[34px] inline-flex items-center gap-1 font-medium text-ink-secondary"
                >
                  <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
                  เปลี่ยนข้อเท็จจริง
                </button>
              </div>

              <h4 className="text-sm font-bold text-ink">{currentCase.title}</h4>
              <p className="border-l-2 border-hairline pl-3 text-xs text-ink-secondary leading-relaxed">
                {currentCase.summary}
              </p>

              <div className="space-y-2">
                <textarea
                  rows={2}
                  aria-label="วางหลักกฎหมาย"
                  value={rule}
                  onChange={(e) => setRule(e.target.value)}
                  placeholder="1. วางหลักกฎหมาย (อ้างมาตราและสาระสำคัญ)..."
                  className="w-full rounded-lg border border-hairline bg-paper p-2.5 text-xs text-ink"
                />
                <textarea
                  rows={3}
                  aria-label="วินิจฉัยและปรับบท"
                  value={application}
                  onChange={(e) => setApplication(e.target.value)}
                  placeholder="2. วินิจฉัย / ปรับบท (นำข้อเท็จจริงเข้าสู่องค์ประกอบมาตรา)..."
                  className="w-full rounded-lg border border-hairline bg-paper p-2.5 text-xs text-ink"
                />
                <textarea
                  rows={2}
                  aria-label="สรุปผลทางกฎหมาย"
                  value={conclusion}
                  onChange={(e) => setConclusion(e.target.value)}
                  placeholder="3. สรุปผลทางกฎหมาย..."
                  className="w-full rounded-lg border border-hairline bg-paper p-2.5 text-xs text-ink"
                />
              </div>

              <div className="flex gap-2">
                <button
                  onClick={saveIracDraft}
                  className="min-h-[40px] flex-1 rounded-lg bg-ink py-2.5 text-xs font-semibold text-paper"
                >
                  {draftSaved ? 'บันทึกแล้ว' : 'บันทึกลงเครื่อง'}
                </button>
                <button
                  onClick={() => setShowAnswer((s) => !s)}
                  className="min-h-[40px] flex-1 rounded-lg border border-accent/30 bg-surface py-2.5 text-xs font-semibold text-accent"
                >
                  {showAnswer ? 'ซ่อนแนวคำตอบ' : 'เทียบสำนวนคดีจริง'}
                </button>
              </div>

              {showAnswer && (
                <div className="border-t border-hairline pt-3 space-y-2">
                  <div className="text-xs font-semibold text-ink-muted">มาตราที่อ้างในคดีจริง:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {currentCase.sections.map((secId) => (
                      <button
                        key={secId}
                        onClick={() => onOpenSection(secId)}
                        className="min-h-[32px] px-2.5 py-0.5 rounded-md border border-hairline bg-paper text-xs font-medium text-ink"
                      >
                        {formatSectionRef(secId)}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-ink-secondary leading-relaxed">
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
