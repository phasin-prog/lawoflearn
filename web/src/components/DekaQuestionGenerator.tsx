import { useEffect, useState } from 'react';
import { Check, Eye, EyeOff, HelpCircle, Shuffle, X } from 'lucide-react';
import type { DekaEntry, LawSection, RUCourse, WritingConnector } from '../types';
import { db } from '../lib/db';
import { loadDekasIndex, loadSectionById, loadWritingKit } from '../lib/dataLoader';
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

  const [rule, setRule] = useState('');
  const [application, setApplication] = useState('');
  const [conclusion, setConclusion] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [connectors, setConnectors] = useState<WritingConnector[]>([]);
  const [showConnectors, setShowConnectors] = useState(false);

  const [checks, setChecks] = useState<[boolean, boolean, boolean]>([false, false, false]);

  useEffect(() => {
    loadDekasIndex().then(setDekas).catch(console.error);
    loadWritingKit()
      .then((kit) => setConnectors(kit.connectors))
      .catch(console.error);
  }, []);

  function insertConnector(c: WritingConnector) {
    if (c.stage === 'rule') {
      setRule((prev) => (prev ? `${prev}\n${c.label}` : c.label));
    } else if (c.stage === 'conclude') {
      setConclusion((prev) => (prev ? `${prev}\n${c.label}` : c.label));
    } else {
      setApplication((prev) => (prev ? `${prev}\n${c.label}` : c.label));
    }
  }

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
      {/* Controls */}
      <div className="rounded-xl border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] p-3.5 space-y-2.5">
        <div className="flex gap-2">
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="flex-1 rounded-lg border border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5] dark:bg-[#222226] px-2.5 py-2 text-xs font-medium text-[#18181B] dark:text-[#F4F4F5]"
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
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#8B1E24] px-3.5 py-2 text-xs font-semibold text-white shrink-0"
          >
            <Shuffle className="w-3.5 h-3.5" strokeWidth={1.5} />
            สุ่มโจทย์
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
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium border ${
                  sourceFilter === s.key
                    ? 'bg-[#18181B] text-white border-[#18181B] dark:bg-[#F4F4F5] dark:text-[#111113]'
                    : 'bg-[#FAF9F5] dark:bg-[#222226] text-[#52525B] dark:text-[#A1A1AA] border-[#E6E3DC] dark:border-[#2A2A2F]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {initialSectionId && (
            <button
              onClick={onClearInitialSection}
              className="inline-flex items-center gap-1 rounded-md border border-[#8B1E24]/30 px-2 py-0.5 text-[11px] font-semibold text-[#8B1E24] dark:text-[#E06C75]"
            >
              มาตรา {initialSectionId.replace('-', ' ม.')}
              <X className="w-3 h-3" strokeWidth={1.5} />
            </button>
          )}
        </div>
      </div>

      {!question ? (
        <div className="rounded-xl border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] p-6 text-center text-xs text-[#71717A]">
          ไม่พบฎีกาที่ตรงกับตัวกรองนี้
        </div>
      ) : (
        <div className="space-y-3">
          {/* Exam Question Card */}
          <div className="rounded-xl border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-bold text-[#8B1E24] dark:text-[#E06C75]">
                {question.courseCode} · {question.deka.relationType}
              </span>
              <span className="text-[#71717A]">โจทย์จำลองจากฎีกา</span>
            </div>

            <div className="font-law text-[15px] text-[#18181B] dark:text-[#F4F4F5] leading-[1.8]">
              {question.prompt}
            </div>

            <div className="border-l-2 border-[#8B1E24] dark:border-[#E06C75] pl-3 text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] leading-relaxed">
              คำถาม: {question.questionAsk}
            </div>

            {/* Progressive 3-Level Hints */}
            <div className="space-y-2 pt-1">
              <button
                onClick={() => setHintLevel((lvl) => (lvl < 3 ? lvl + 1 : 0))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5] dark:bg-[#222226] px-3 py-1.5 text-xs font-medium text-[#18181B] dark:text-[#F4F4F5]"
              >
                <HelpCircle className="w-3.5 h-3.5 text-[#8B1E24] dark:text-[#E06C75]" strokeWidth={1.5} />
                {hintLevel < 3 ? `ขอคำใบ้ (${hintLevel}/3)` : 'ซ่อนคำใบ้'}
              </button>

              {hintLevel >= 1 && (
                <div className="rounded-lg border border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5] dark:bg-[#222226] p-2.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                  <strong className="text-[#18181B] dark:text-[#F4F4F5]">ขั้นที่ 1 (หมวดวิชา): </strong>
                  {question.hints.level1Course}
                </div>
              )}

              {hintLevel >= 2 && (
                <div className="rounded-lg border border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5] dark:bg-[#222226] p-2.5 text-xs space-y-1.5">
                  <div className="font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                    ขั้นที่ 2 (มาตราที่เกี่ยวข้อง):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {question.hints.level2Sections.map((secId) => (
                      <button
                        key={secId}
                        onClick={() => onOpenSection(secId)}
                        className="px-2 py-0.5 rounded-md border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] text-[11px] font-medium text-[#18181B] dark:text-[#F4F4F5] hover:border-[#8B1E24]"
                      >
                        {secId.replace('-', ' ม.')}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {hintLevel >= 3 && (
                <div className="rounded-lg border border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5] dark:bg-[#222226] p-2.5 text-xs space-y-1 text-[#52525B] dark:text-[#A1A1AA]">
                  <div className="font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                    ขั้นที่ 3 (จุดที่ต้องเขียนให้ครบ):
                  </div>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {question.hints.level3Checklist.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* 3-Step Answer Workspace */}
          <div className="rounded-xl border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-bold text-[#18181B] dark:text-[#F4F4F5]">
                ฝึกเขียนตอบ 3 ขั้นตอน
              </h4>
              {connectors.length > 0 && (
                <button
                  onClick={() => setShowConnectors((s) => !s)}
                  className="text-[11px] font-semibold text-[#8B1E24] dark:text-[#E06C75] hover:underline"
                >
                  {showConnectors ? 'ซ่อนคำเชื่อม' : '+ ตัวช่วยคำเชื่อม'}
                </button>
              )}
            </div>

            {showConnectors && connectors.length > 0 && (
              <div className="rounded-lg border border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5] dark:bg-[#222226] p-2.5 space-y-1.5">
                <div className="text-[10px] font-semibold text-[#71717A]">
                  แตะเพื่อแทรกลงช่องคำตอบ:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {connectors.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => insertConnector(c)}
                      className="px-2 py-1 rounded-md border border-[#E6E3DC] dark:border-[#2A2A2F] bg-white dark:bg-[#18181B] text-[10px] font-medium text-[#18181B] dark:text-[#F4F4F5] text-left hover:border-[#8B1E24]"
                    >
                      + {c.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <textarea
              rows={2}
              value={rule}
              onChange={(e) => setRule(e.target.value)}
              placeholder="1. วางหลักกฎหมาย (อ้างเลขมาตรา + หลักเกณฑ์)..."
              className="w-full rounded-lg border border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5] dark:bg-[#111113] p-2.5 text-xs focus:outline-none focus:border-[#8B1E24]"
            />
            <textarea
              rows={3}
              value={application}
              onChange={(e) => setApplication(e.target.value)}
              placeholder="2. วินิจฉัย / ปรับบท (นำข้อเท็จจริงในโจทย์เข้าองค์ประกอบมาตรา)..."
              className="w-full rounded-lg border border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5] dark:bg-[#111113] p-2.5 text-xs focus:outline-none focus:border-[#8B1E24]"
            />
            <textarea
              rows={2}
              value={conclusion}
              onChange={(e) => setConclusion(e.target.value)}
              placeholder="3. สรุป (ตอบคำถามโจทย์ฟันธง)..."
              className="w-full rounded-lg border border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5] dark:bg-[#111113] p-2.5 text-xs focus:outline-none focus:border-[#8B1E24]"
            />

            <div className="flex gap-2 pt-1">
              <button
                onClick={handleSaveDraft}
                className="flex-1 rounded-lg bg-[#18181B] dark:bg-[#F4F4F5] py-2.5 text-xs font-semibold text-white dark:text-[#111113]"
              >
                {savedNotice ? 'บันทึกแล้ว' : 'บันทึกคำตอบ'}
              </button>
              <button
                onClick={() => setShowAnswer((s) => !s)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#8B1E24]/30 bg-white dark:bg-[#18181B] py-2.5 text-xs font-semibold text-[#8B1E24] dark:text-[#E06C75]"
              >
                {showAnswer ? <EyeOff className="w-4 h-4" strokeWidth={1.5} /> : <Eye className="w-4 h-4" strokeWidth={1.5} />}
                {showAnswer ? 'ซ่อนธงคำตอบ' : 'เฉลยธงคำตอบ'}
              </button>
            </div>
          </div>

          {/* Model Answer */}
          {showAnswer && (
            <div className="rounded-xl border border-[#166534]/30 dark:border-emerald-700/40 bg-white dark:bg-[#18181B] p-4 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
                <span className="font-bold text-[#8B1E24] dark:text-[#E06C75]">
                  คำพิพากษาศาลฎีกาที่ {question.modelAnswer.dekaNo}
                </span>
                <span className="font-semibold text-[#166534] dark:text-emerald-400">
                  ประเมินตนเอง: {checkScore}/3
                </span>
              </div>

              <div className="text-xs text-[#18181B] dark:text-[#F4F4F5] leading-relaxed">
                <strong>แนววินิจฉัย: </strong>
                {question.modelAnswer.holding}
              </div>

              <div className="rounded-lg bg-[#FAF9F5] dark:bg-[#222226] p-2.5 text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
                <strong>ข้อสังเกตห้องสอบ: </strong>
                {question.modelAnswer.summaryTip}
              </div>

              {primarySectionText && (
                <div className="font-law border-l-2 border-[#E6E3DC] dark:border-[#2A2A2F] pl-3 text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                  <div className="font-sans font-bold text-[#18181B] dark:text-[#F4F4F5] mb-1">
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
                    className="px-2.5 py-1 rounded-md border border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5] dark:bg-[#222226] text-[11px] font-medium text-[#18181B] dark:text-[#F4F4F5]"
                  >
                    อ่าน {secId.replace('-', ' ม.')}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5 pt-2 border-t border-[#E6E3DC] dark:border-[#2A2A2F]">
                {[
                  'อ้างเลขมาตราหลัก / มาตราพ่วงถูกต้อง',
                  'ปรับข้อเท็จจริงครบตามองค์ประกอบ',
                  'สรุปผลตรงตามแนวคำพิพากษาศาลฎีกา'
                ].map((label, idx) => (
                  <label key={idx} className="flex items-center gap-2 text-xs text-[#18181B] dark:text-[#F4F4F5]">
                    <input
                      type="checkbox"
                      checked={checks[idx]}
                      onChange={(e) => {
                        const next: [boolean, boolean, boolean] = [...checks] as [boolean, boolean, boolean];
                        next[idx] = e.target.checked;
                        setChecks(next);
                      }}
                      className="rounded accent-[#8B1E24]"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>

              <button
                onClick={handleMarkPassedAndNext}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#18181B] dark:bg-[#F4F4F5] py-2.5 text-xs font-semibold text-white dark:text-[#111113]"
              >
                <Check className="w-4 h-4" strokeWidth={1.5} />
                บันทึกว่าผ่านข้อนี้ → โจทย์ถัดไป
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
