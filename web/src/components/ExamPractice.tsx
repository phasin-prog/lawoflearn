import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Eye, EyeOff, RefreshCw } from 'lucide-react';
import type { CaseEntry, LawSection, RUCourse } from '../types';
import { db, recordStudyReview, type StudyProgress } from '../lib/db';
import { loadCasesIndex, loadSectionById } from '../lib/dataLoader';
import { formatSectionRef } from '../lib/lawLabels';
import {
  buildInteractiveCloze,
  estimateRetention,
  previewSm2Intervals,
  type ReviewQuality
} from '../lib/learningEngine';
import { DekaQuestionGenerator } from './DekaQuestionGenerator';
import { WritingTutor } from './WritingTutor';
import { handleTabListKeyDown } from '../lib/a11y';

interface ExamPracticeProps {
  courses: RUCourse[];
  initialSectionId?: string | null;
  initialMode?: 'generator' | 'cloze' | 'weak' | null;
  onClearInitialSection?: () => void;
  onClearInitialMode?: () => void;
  onMasteryChange: () => void;
  onOpenSection: (sectionId: string) => void;
}

export function ExamPractice({
  courses,
  initialSectionId,
  initialMode,
  onClearInitialSection,
  onClearInitialMode,
  onMasteryChange,
  onOpenSection
}: ExamPracticeProps) {
  const [mode, setMode] = useState<'generator' | 'writing' | 'cloze' | 'irac'>('generator');
  const [weakPreset, setWeakPreset] = useState<'ALL' | 'weak'>('ALL');

  useEffect(() => {
    if (initialSectionId) {
      setMode('generator');
      setWeakPreset('ALL');
    }
  }, [initialSectionId]);

  useEffect(() => {
    if (!initialMode) return;
    if (initialMode === 'cloze') {
      setMode('cloze');
      setWeakPreset('ALL');
    } else if (initialMode === 'weak') {
      setMode('generator');
      setWeakPreset('weak');
    } else {
      setMode('generator');
      setWeakPreset('ALL');
    }
    onClearInitialMode?.();
  }, [initialMode, onClearInitialMode]);

  const allHot = useMemo(() => [...new Set(courses.flatMap((c) => c.hotSections))], [courses]);
  const [dueQueue, setDueQueue] = useState<string[]>([]);
  const [clozeIdx, setClozeIdx] = useState(0);
  const [currentSec, setCurrentSec] = useState<LawSection | null>(null);
  const [currentProg, setCurrentProg] = useState<StudyProgress | undefined>(undefined);
  const [revealed, setRevealed] = useState(false);
  const [revealedBlanks, setRevealedBlanks] = useState<Set<number>>(new Set());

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
    const due = allHot
      .filter((id) => {
        const p = progMap.get(id);
        if (!p) return true;
        return (p.nextReviewAt ?? 0) <= now || p.mastery === 0;
      })
      .sort((a, b) => {
        const pa = progMap.get(a);
        const pb = progMap.get(b);
        return (pa?.nextReviewAt ?? 0) - (pb?.nextReviewAt ?? 0);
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
    setRevealedBlanks(new Set());
    Promise.all([loadSectionById(id), db.studyProgress.get(id)])
      .then(([sec, prog]) => {
        setCurrentSec(sec);
        setCurrentProg(prog);
      })
      .catch(console.error);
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

  const clozeSegments = useMemo(
    () => (currentSec ? buildInteractiveCloze(currentSec.text) : []),
    [currentSec]
  );

  const intervalPreviews = useMemo(() => previewSm2Intervals(currentProg), [currentProg]);
  const retentionPct = useMemo(
    () => (currentProg ? estimateRetention(currentProg) : null),
    [currentProg]
  );

  async function handleSrsReview(quality: ReviewQuality) {
    if (!currentSec) return;
    await recordStudyReview(currentSec.id, quality);
    onMasteryChange();
    // ทบทวนแล้วรายการนี้อาจถูกถอดออกจากคิว: คง index เดิมไว้เพราะรายการถัดไปจะเลื่อนมาแทนที่
    // (ถ้าเลื่อน index ด้วยจะข้ามมาตรถัดไปหนึ่งรายการ)
    await refreshDueQueue();
  }

  // Keyboard shortcuts in Cloze SRS mode (Space = reveal/hide, 1-4 = SM-2 rate)
  useEffect(() => {
    if (mode !== 'cloze' || !currentSec) return;
    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setRevealed((r) => !r);
      } else if (e.key === '1') {
        handleSrsReview('again');
      } else if (e.key === '2') {
        handleSrsReview('hard');
      } else if (e.key === '3') {
        handleSrsReview('good');
      } else if (e.key === '4') {
        handleSrsReview('easy');
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, currentSec]);

  function toggleBlank(idx: number) {
    setRevealedBlanks((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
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
      <div
        role="tablist"
        aria-label="โหมดฝึกสอบ"
        onKeyDown={(e) =>
          handleTabListKeyDown(
            e,
            ['generator', 'writing', 'cloze', 'irac'] as const,
            mode,
            (next) => setMode(next)
          )
        }
        className="grid grid-cols-2 gap-1 rounded-lg bg-subtle p-1 sm:grid-cols-4"
      >
        {[
          { key: 'generator', label: 'โจทย์ฎีกา' },
          { key: 'writing', label: 'ติวเขียนตอบ' },
          { key: 'cloze', label: 'ท่องตัวบทแบบเว้นระยะ' },
          { key: 'irac', label: 'คลังคดี' }
        ].map((m) => (
          <button
            key={m.key}
            role="tab"
            aria-selected={mode === m.key}
            tabIndex={mode === m.key ? 0 : -1}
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
          key={weakPreset}
          courses={courses}
          initialSectionId={initialSectionId}
          initialSourceFilter={weakPreset}
          onClearInitialSection={onClearInitialSection}
          onOpenSection={onOpenSection}
          onMasteryChange={onMasteryChange}
        />
      ) : mode === 'writing' ? (
        <WritingTutor onOpenSection={onOpenSection} />
      ) : mode === 'cloze' ? (
        <div className="rounded-xl border border-hairline bg-surface p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-accent">
                {currentSec ? `${currentSec.code.toUpperCase()} · มาตรา ${currentSec.section}` : 'กำลังโหลด...'}
              </span>
              <span className="tabular-nums text-[11px] text-ink-muted">
                คิวทบทวน {dueQueue.length} มาตรา
              </span>
              {retentionPct !== null && (
                <span className="tabular-nums rounded border border-hairline bg-paper px-1.5 py-0.5 text-[11px] font-semibold text-ink-secondary">
                  ความจำ {retentionPct}%
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {currentSec && (
                <button
                  onClick={() => onOpenSection(currentSec.id)}
                  className="min-h-[34px] inline-flex items-center gap-1 text-xs font-medium text-ink-secondary hover:text-accent"
                >
                  <BookOpen className="w-3.5 h-3.5" strokeWidth={1.5} />
                  ดูฎีกา/องค์ประกอบ
                </button>
              )}
              <button
                onClick={() => setClozeIdx((i) => i + 1)}
                className="min-h-[34px] inline-flex items-center gap-1 text-xs font-medium text-ink-secondary hover:text-ink"
              >
                <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
                ข้ามมาตรา
              </button>
            </div>
          </div>

          {currentSec && (
            <>
              <p className="text-[11px] text-ink-muted">
                แตะที่ช่องว่างเพื่อเฉลยทีละคำ หรือกดแป้นวรรคเพื่อเฉลยทั้งหมด · คีย์ลัดประเมินผล: 1-4
              </p>

              <div className="font-law border-l-2 border-accent pl-4 py-1 text-sm leading-[1.9] text-ink whitespace-pre-line">
                {revealed
                  ? currentSec.text
                  : clozeSegments.map((seg, idx) => {
                      if (!seg.isBlank) return <span key={idx}>{seg.text}</span>;
                      const shown = revealedBlanks.has(seg.blankIndex);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => toggleBlank(seg.blankIndex)}
                          className={`mx-0.5 inline rounded px-1.5 py-0.5 font-law transition ${
                            shown
                              ? 'bg-accent-subtle text-accent font-semibold'
                              : 'border border-dashed border-accent/60 bg-paper text-ink-muted hover:border-accent'
                          }`}
                        >
                          {shown ? seg.text : '  ......  '}
                        </button>
                      );
                    })}
              </div>

              <button
                onClick={() => setRevealed((r) => !r)}
                className="min-h-[40px] w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-hairline bg-paper py-2.5 text-xs font-semibold text-ink hover:border-accent"
              >
                {revealed ? <EyeOff className="w-4 h-4" strokeWidth={1.5} /> : <Eye className="w-4 h-4" strokeWidth={1.5} />}
                {revealed ? 'ซ่อนคำสำคัญกลับเป็นแบบทดสอบ' : 'เฉลยตัวบทเต็ม (Space)'}
              </button>

              <div className="space-y-1.5 pt-2 border-t border-hairline">
                <div className="text-[11px] text-ink-muted">
                  ประเมินความจำ (ทบทวนแบบเว้นระยะ):
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    [
                      { q: 'again', keyHint: '1', label: 'ลืม', cls: 'border-accent/40 bg-paper text-accent' },
                      { q: 'hard', keyHint: '2', label: 'ยาก', cls: 'border-hairline bg-paper text-ink' },
                      { q: 'good', keyHint: '3', label: 'จำได้', cls: 'border-hairline bg-paper text-ink' },
                      { q: 'easy', keyHint: '4', label: 'แม่นมาก', cls: 'border-ink bg-ink text-paper' }
                    ] as const
                  ).map((btn) => (
                    <button
                      key={btn.q}
                      onClick={() => handleSrsReview(btn.q)}
                      className={`min-h-[44px] flex flex-col items-center justify-center rounded-lg border py-1.5 transition hover:border-accent ${btn.cls}`}
                    >
                      <span className="text-xs font-semibold">
                        {btn.label} <span className="opacity-60">({btn.keyHint})</span>
                      </span>
                      <span className="tabular-nums text-[11px] opacity-75">
                        {intervalPreviews[btn.q]}
                      </span>
                    </button>
                  ))}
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
