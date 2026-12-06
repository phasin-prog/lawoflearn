import { useEffect, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, HelpCircle, Scale, Shuffle, Sparkles, X } from 'lucide-react';
import type { DekaEntry, LawSection, RUCourse } from '../types';
import { db } from '../lib/db';
import { loadDekasIndex, loadSectionById } from '../lib/dataLoader';
import {
  generateQuestionFromDeka,
  pickRandomDeka,
  type GeneratedQuestion
} from '../lib/questionGenerator';

interface DekaQuestionGeneratorProps {
  courses: RUCourse[];
  initialSectionId?: string | null;
  onClearInitialSection?: () => void;
  onOpenSection: (sectionId: string) => void;
  onMasteryChange: () => void;
}

export function DekaQuestionGenerator({
  courses,
  initialSectionId,
  onClearInitialSection,
  onOpenSection,
  onMasteryChange
}: DekaQuestionGeneratorProps) {
  const [dekas, setDekas] = useState<DekaEntry[]>([]);
  const [courseFilter, setCourseFilter] = useState<string>('ALL');
  const [sourceFilter, setSourceFilter] = useState<'ALL' | 'landmark' | 'archive'>('ALL');
  const [seed, setSeed] = useState<number>(0);
  const [question, setQuestion] = useState<GeneratedQuestion | null>(null);
  const [hintLevel, setHintLevel] = useState<number>(0);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);
  const [primarySectionText, setPrimarySectionText] = useState<LawSection | null>(null);

  // 3-Step IRAC Answer State
  const [rule, setRule] = useState('');
  const [application, setApplication] = useState('');
  const [conclusion, setConclusion] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  // Self-grading checks
  const [checks, setChecks] = useState<[boolean, boolean, boolean]>([false, false, false]);

  useEffect(() => {
    loadDekasIndex().then(setDekas).catch(console.error);
  }, []);

  function generateNext(dekaList: DekaEntry[], nextSeed: number, excludeId?: string) {
    const picked = pickRandomDeka(
      dekaList,
      {
        course: courseFilter,
        source: sourceFilter,
        sectionId: initialSectionId || undefined
      },
      excludeId
    );
    if (!picked) {
      setQuestion(null);
      return;
    }
    setQuestion(generateQuestionFromDeka(picked, nextSeed));
    setHintLevel(0);
    setShowAnswer(false);
    setChecks([false, false, false]);
    setPrimarySectionText(null);
  }

  useEffect(() => {
    if (dekas.length === 0) return;
    generateNext(dekas, seed);
  }, [dekas, courseFilter, sourceFilter, initialSectionId]);

  useEffect(() => {
    if (!question) return;
    db.iracDrafts.get(question.deka.id).then((d) => {
      setRule(d?.rule || '');
      setApplication(d?.application || '');
      setConclusion(d?.conclusion || '');
    });
    const firstSec = question.deka.sections[0];
    if (firstSec) {
      loadSectionById(firstSec).then(setPrimarySectionText).catch(() => setPrimarySectionText(null));
    }
  }, [question?.deka.id]);

  function handleRandomize() {
    const nextSeed = seed + 1;
    setSeed(nextSeed);
    generateNext(dekas, nextSeed, question?.deka.id);
  }

  async function handleSaveDraft() {
    if (!question) return;
    await db.iracDrafts.put({
      caseId: question.deka.id,
      rule,
      application,
      conclusion,
      updatedAt: Date.now()
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  }

  async function handleMarkPassedAndNext() {
    if (!question) return;
    const primarySec = question.deka.sections[0];
    if (primarySec) {
      await db.studyProgress.put({
        sectionId: primarySec,
        mastery: 3,
        lastReviewedAt: Date.now()
      });
      onMasteryChange();
    }
    handleRandomize();
  }

  const checkScore = checks.filter(Boolean).length;

  return (
    <div className="space-y-4">
      {/* Controls Bar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-3.5 space-y-2.5 shadow-xs">
        <div className="flex gap-2">
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100"
          >
            <option value="ALL">ทุกวิชานิติศาสตร์</option>
            {courses.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} — {c.title}
              </option>
            ))}
          </select>
          <button
            onClick={handleRandomize}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-900 hover:bg-blue-800 px-3.5 py-2 text-xs font-bold text-white shadow-xs shrink-0"
          >
            <Shuffle className="w-3.5 h-3.5" />
            สุ่มโจทย์ใหม่
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex gap-1.5">
            {[
              { key: 'ALL', label: 'ทั้งหมด' },
              { key: 'landmark', label: 'ฎีกาแม่บท' },
              { key: 'archive', label: 'จากคลังคดีจริง' }
            ].map((s) => (
              <button
                key={s.key}
                onClick={() => setSourceFilter(s.key as 'ALL' | 'landmark' | 'archive')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                  sourceFilter === s.key
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {initialSectionId && (
            <button
              onClick={onClearInitialSection}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-100 dark:bg-amber-900/40 px-2 py-1 text-[11px] font-bold text-amber-800 dark:text-amber-300"
            >
              มาตรา: {initialSectionId.replace('-', ' ม.')}
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {!question ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6 text-center text-xs text-slate-500">
          ไม่พบฎีกาที่ตรงกับตัวกรองนี้ ลองเปลี่ยนวิชาหรือแหล่งข้อมูลด้านบนครับ
        </div>
      ) : (
        <div className="space-y-3">
          {/* Generated Hypothetical Question Card */}
          <div className="rounded-2xl border-2 border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-800 p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="rounded-lg bg-blue-100 dark:bg-blue-900/50 px-2 py-0.5 text-[11px] font-bold text-blue-800 dark:text-blue-200">
                  {question.courseCode}
                </span>
                <span className="rounded-lg bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                  {question.deka.relationType}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
                <Sparkles className="w-3.5 h-3.5" />
                โจทย์จำลองจากฎีกา
              </span>
            </div>

            <div className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed">
              {question.prompt}
            </div>

            <div className="rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-800 p-3 text-xs font-bold text-blue-900 dark:text-blue-200 leading-relaxed">
              คำถาม: {question.questionAsk}
            </div>

            {/* Progressive 3-Level Hints */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <button
                  onClick={() => setHintLevel((lvl) => (lvl < 3 ? lvl + 1 : 0))}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-700 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-amber-600" />
                  {hintLevel < 3 ? `ขอคำใบ้ (${hintLevel}/3)` : 'ซ่อนคำใบ้'}
                </button>
              </div>

              {hintLevel >= 1 && (
                <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-2.5 text-xs text-amber-900 dark:text-amber-200">
                  <strong>ใบ้ขั้นที่ 1 (หมวดวิชา):</strong> {question.hints.level1Course}
                </div>
              )}

              {hintLevel >= 2 && (
                <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 p-2.5 text-xs space-y-1.5">
                  <div className="font-bold text-indigo-800 dark:text-indigo-200">
                    ใบ้ขั้นที่ 2 (มาตราที่เกี่ยวข้อง — แตะเพื่ออ่านตัวบท):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {question.hints.level2Sections.map((secId) => (
                      <button
                        key={secId}
                        onClick={() => onOpenSection(secId)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-700 text-[11px] font-bold text-indigo-800 dark:text-indigo-200"
                      >
                        <Scale className="w-3 h-3" />
                        {secId.replace('-', ' ม.')}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {hintLevel >= 3 && (
                <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 p-2.5 text-xs space-y-1 text-emerald-900 dark:text-emerald-200">
                  <div className="font-bold">ใบ้ขั้นที่ 3 (จุดที่ต้องเขียนให้ครบ):</div>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {question.hints.level3Checklist.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* 3-Step Ramkhamhaeng Answer Workspace */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 space-y-2.5">
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
              ฝึกเขียนตอบแบบ 3 ขั้นตอน (สไตล์ข้อสอบ ม.รามฯ)
            </h4>
            <textarea
              rows={2}
              value={rule}
              onChange={(e) => setRule(e.target.value)}
              placeholder="1. วางหลักกฎหมาย (อ้างเลขมาตรา + หลักเกณฑ์)..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2.5 text-xs"
            />
            <textarea
              rows={3}
              value={application}
              onChange={(e) => setApplication(e.target.value)}
              placeholder="2. วินิจฉัย / ปรับบท (นำข้อเท็จจริงในโจทย์เข้าองค์ประกอบมาตรา)..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2.5 text-xs"
            />
            <textarea
              rows={2}
              value={conclusion}
              onChange={(e) => setConclusion(e.target.value)}
              placeholder="3. สรุป (ตอบคำถามโจทย์ฟันธง)..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2.5 text-xs"
            />

            <div className="flex gap-2 pt-1">
              <button
                onClick={handleSaveDraft}
                className="flex-1 rounded-xl bg-blue-900 py-2.5 text-xs font-bold text-white"
              >
                {savedNotice ? 'บันทึกแล้ว ✓' : 'บันทึกคำตอบลงเครื่อง'}
              </button>
              <button
                onClick={() => setShowAnswer((s) => !s)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-400 bg-amber-50 dark:bg-amber-900/30 py-2.5 text-xs font-bold text-amber-900 dark:text-amber-200"
              >
                {showAnswer ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                {showAnswer ? 'ซ่อนธงคำตอบ' : 'เฉลยธงคำตอบอิงฎีกา'}
              </button>
            </div>
          </div>

          {/* Model Answer & Self-Grading */}
          {showAnswer && (
            <div className="rounded-2xl border-2 border-emerald-300 dark:border-emerald-700 bg-emerald-50/60 dark:bg-emerald-950/30 p-4 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-amber-300">
                  คำพิพากษาศาลฎีกาที่ {question.modelAnswer.dekaNo}
                </span>
                <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  ประเมินตนเอง: {checkScore}/3
                </span>
              </div>

              <div className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                <strong>แนววินิจฉัย:</strong> {question.modelAnswer.holding}
              </div>

              <div className="text-[11px] font-semibold text-blue-800 dark:text-blue-300 bg-white/80 dark:bg-slate-800 rounded-xl p-2.5">
                💡 ทริคห้องสอบ: {question.modelAnswer.summaryTip}
              </div>

              {primarySectionText && (
                <div className="rounded-xl bg-white dark:bg-slate-800 border border-emerald-200 dark:border-emerald-800 p-2.5 text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed">
                  <div className="font-bold text-emerald-800 dark:text-emerald-300 mb-1">
                    ตัวบทหลัก (มาตรา {primarySectionText.section}):
                  </div>
                  {primarySectionText.text}
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                {question.modelAnswer.sections.map((secId) => (
                  <button
                    key={secId}
                    onClick={() => onOpenSection(secId)}
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-700 text-[11px] font-bold text-blue-800 dark:text-blue-300"
                  >
                    อ่าน {secId.replace('-', ' ม.')}
                  </button>
                ))}
              </div>

              {/* Self-grading checkboxes */}
              <div className="space-y-1.5 pt-1 border-t border-emerald-200 dark:border-emerald-800">
                {[
                  'อ้างเลขมาตราหลัก / มาตราพ่วงถูกต้อง',
                  'ปรับข้อเท็จจริงครบตามองค์ประกอบ',
                  'สรุปผลตรงตามแนวคำพิพากษาศาลฎีกา'
                ].map((label, idx) => (
                  <label key={idx} className="flex items-center gap-2 text-xs text-slate-800 dark:text-slate-200">
                    <input
                      type="checkbox"
                      checked={checks[idx]}
                      onChange={(e) => {
                        const next: [boolean, boolean, boolean] = [...checks] as [boolean, boolean, boolean];
                        next[idx] = e.target.checked;
                        setChecks(next);
                      }}
                      className="rounded accent-emerald-600"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>

              <button
                onClick={handleMarkPassedAndNext}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 py-2.5 text-xs font-bold text-white"
              >
                <CheckCircle2 className="w-4 h-4" />
                บันทึกว่าผ่านข้อนี้ → โจทย์ถัดไป
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
