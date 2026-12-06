import { useEffect, useMemo, useState } from 'react';
import { Check, Eye, EyeOff, HelpCircle, Shuffle, X } from 'lucide-react';
import type { DekaEntry, LawSection, RUCourse, WritingConnector } from '../types';
import { db, recordStudyReview } from '../lib/db';
import { loadDekasIndex, loadSectionById, loadWritingKit } from '../lib/dataLoader';
import { normalizeDigits } from '../lib/search';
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
      await recordStudyReview(primarySec, 'good');
      onMasteryChange();
    }
    handleRandomize();
  }

  const autoCheck = useMemo(() => {
    if (!question) return null;
    const combined = normalizeDigits(`${rule} ${application} ${conclusion}`);
    if (combined.trim().length < 5) return null;

    const matchedSections = question.modelAnswer.sections.filter((secId) => {
      const secNum = secId.split('-')[1];
      return combined.includes(secNum);
    });

    const candidateTerms = [
      'โมฆะ', 'โมฆียะ', 'เจตนา', 'ประมาท', 'สุจริต', 'ทุจริต', 'ครอบครอง',
      'เปิดเผย', 'สงบ', 'ค่าสินไหม', 'ผิดนัด', 'บอกเลิก', 'หลักฐานเป็นหนังสือ',
      'สินสมรส', 'ทายาท', 'ป้องกัน', 'พยายาม', 'ตัวการ', 'ลักทรัพย์', 'ยักยอก',
      'ฉ้อโกง', 'อำนาจฟ้อง', 'เคลือบคลุม', 'ฟ้องซ้ำ', 'อุทธรณ์', 'ล้มละลาย', 'ศาลแขวง'
    ];
    const targetKeywords = candidateTerms.filter((t) =>
      `${question.deka.title} ${question.deka.holding}`.includes(t)
    );
    const matchedKeywords = targetKeywords.filter((t) => combined.includes(t));

    return {
      matchedSections: matchedSections.length,
      totalSections: question.modelAnswer.sections.length,
      matchedKeywords,
      totalKeywords: targetKeywords.length
    };
  }, [question, rule, application, conclusion]);

  const checkScore = checks.filter(Boolean).length;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-hairline bg-surface p-3.5 space-y-2.5">
        <div className="flex gap-2">
          <select
            aria-label="เลือกวิชานิติศาสตร์"
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="flex-1 rounded-lg border border-hairline bg-paper px-2.5 py-2 text-xs font-medium text-ink"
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
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold text-white shrink-0"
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
                className={`min-h-[32px] px-2.5 py-1 rounded-md text-xs font-medium border ${
                  sourceFilter === s.key
                    ? 'bg-ink text-paper border-ink'
                    : 'bg-paper text-ink-secondary border-hairline'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {initialSectionId && (
            <button
              onClick={onClearInitialSection}
              className="min-h-[30px] inline-flex items-center gap-1 rounded-md border border-accent/30 px-2 py-0.5 text-xs font-semibold text-accent"
            >
              มาตรา {initialSectionId.replace('-', ' ม.')}
              <X className="w-3 h-3" strokeWidth={1.5} />
            </button>
          )}
        </div>
      </div>

      {!question ? (
        <div className="rounded-xl border border-hairline bg-surface p-6 text-center text-xs text-ink-muted space-y-2">
          <p>ไม่พบฎีกาที่ตรงกับตัวกรองนี้</p>
          <button
            onClick={() => {
              setCourseFilter('ALL');
              setSourceFilter('ALL');
              onClearInitialSection?.();
            }}
            className="min-h-[34px] rounded-lg border border-hairline bg-paper px-3 py-1.5 text-xs font-semibold text-ink"
          >
            ล้างตัวกรอง
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="rounded-xl border border-hairline bg-surface p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-accent">
                {question.courseCode} · {question.deka.relationType}
              </span>
              <span className="text-ink-muted">โจทย์จำลองจากฎีกา</span>
            </div>

            <div className="font-law text-[15px] text-ink leading-[1.8]">{question.prompt}</div>

            <div className="border-l-2 border-accent pl-3 text-xs font-semibold text-ink leading-relaxed">
              คำถาม: {question.questionAsk}
            </div>

            <div className="space-y-2 pt-1">
              <button
                onClick={() => setHintLevel((lvl) => (lvl < 3 ? lvl + 1 : 0))}
                className="min-h-[34px] inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-paper px-3 py-1.5 text-xs font-medium text-ink"
              >
                <HelpCircle className="w-3.5 h-3.5 text-accent" strokeWidth={1.5} />
                {hintLevel < 3 ? `ขอคำใบ้ (${hintLevel}/3)` : 'ซ่อนคำใบ้'}
              </button>

              {hintLevel >= 1 && (
                <div className="rounded-lg border border-hairline bg-paper p-2.5 text-xs text-ink-secondary">
                  <strong className="text-ink">ขั้นที่ 1 (หมวดวิชา): </strong>
                  {question.hints.level1Course}
                </div>
              )}

              {hintLevel >= 2 && (
                <div className="rounded-lg border border-hairline bg-paper p-2.5 text-xs space-y-1.5">
                  <div className="font-semibold text-ink">ขั้นที่ 2 (มาตราที่เกี่ยวข้อง):</div>
                  <div className="flex flex-wrap gap-1.5">
                    {question.hints.level2Sections.map((secId) => (
                      <button
                        key={secId}
                        onClick={() => onOpenSection(secId)}
                        className="min-h-[32px] px-2.5 py-0.5 rounded-md border border-hairline bg-surface text-xs font-medium text-ink hover:border-accent"
                      >
                        {secId.replace('-', ' ม.')}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {hintLevel >= 3 && (
                <div className="rounded-lg border border-hairline bg-paper p-2.5 text-xs space-y-1 text-ink-secondary">
                  <div className="font-semibold text-ink">ขั้นที่ 3 (จุดที่ต้องเขียนให้ครบ):</div>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {question.hints.level3Checklist.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-hairline bg-surface p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-bold text-ink">ฝึกเขียนตอบ 3 ขั้นตอน</h4>
              {connectors.length > 0 && (
                <button
                  onClick={() => setShowConnectors((s) => !s)}
                  aria-expanded={showConnectors}
                  className="min-h-[32px] text-xs font-semibold text-accent hover:underline"
                >
                  {showConnectors ? 'ซ่อนคำเชื่อม' : '+ ตัวช่วยคำเชื่อม'}
                </button>
              )}
            </div>

            {showConnectors && connectors.length > 0 && (
              <div className="rounded-lg border border-hairline bg-paper p-2.5 space-y-1.5">
                <div className="text-[11px] font-semibold text-ink-muted">
                  แตะเพื่อแทรกลงช่องคำตอบ:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {connectors.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => insertConnector(c)}
                      className="min-h-[30px] px-2 py-1 rounded-md border border-hairline bg-surface text-[11px] font-medium text-ink text-left hover:border-accent"
                    >
                      + {c.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <textarea
              rows={2}
              aria-label="วางหลักกฎหมาย"
              value={rule}
              onChange={(e) => setRule(e.target.value)}
              placeholder="1. วางหลักกฎหมาย (อ้างเลขมาตรา + หลักเกณฑ์)..."
              className="w-full rounded-lg border border-hairline bg-paper p-2.5 text-xs text-ink"
            />
            <textarea
              rows={3}
              aria-label="วินิจฉัยและปรับบท"
              value={application}
              onChange={(e) => setApplication(e.target.value)}
              placeholder="2. วินิจฉัย / ปรับบท (นำข้อเท็จจริงในโจทย์เข้าองค์ประกอบมาตรา)..."
              className="w-full rounded-lg border border-hairline bg-paper p-2.5 text-xs text-ink"
            />
            <textarea
              rows={2}
              aria-label="สรุปผลทางกฎหมาย"
              value={conclusion}
              onChange={(e) => setConclusion(e.target.value)}
              placeholder="3. สรุป (ตอบคำถามโจทย์ฟันธง)..."
              className="w-full rounded-lg border border-hairline bg-paper p-2.5 text-xs text-ink"
            />

            <div className="flex gap-2 pt-1">
              <button
                onClick={handleSaveDraft}
                className="min-h-[40px] flex-1 rounded-lg bg-ink py-2.5 text-xs font-semibold text-paper"
              >
                {savedNotice ? 'บันทึกแล้ว' : 'บันทึกคำตอบ'}
              </button>
              <button
                onClick={() => setShowAnswer((s) => !s)}
                aria-expanded={showAnswer}
                className="min-h-[40px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-accent/30 bg-surface py-2.5 text-xs font-semibold text-accent"
              >
                {showAnswer ? <EyeOff className="w-4 h-4" strokeWidth={1.5} /> : <Eye className="w-4 h-4" strokeWidth={1.5} />}
                {showAnswer ? 'ซ่อนธงคำตอบ' : 'เฉลยธงคำตอบ'}
              </button>
            </div>
          </div>

          {showAnswer && (
            <div className="rounded-xl border border-success/30 bg-surface p-4 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
                <span className="font-bold text-accent">
                  คำพิพากษาศาลฎีกาที่ {question.modelAnswer.dekaNo}
                </span>
                <span className="tabular-nums font-semibold text-success">
                  ประเมินตนเอง: {checkScore}/3
                </span>
              </div>

              {autoCheck && (
                <div className="rounded-lg border border-hairline bg-paper p-2.5 text-xs space-y-1">
                  <div className="font-semibold text-ink tabular-nums">
                    ตรวจคำตอบอัตโนมัติ: อ้างเลขมาตรา {autoCheck.matchedSections}/{autoCheck.totalSections}
                    {autoCheck.totalKeywords > 0 &&
                      ` · คำสำคัญกฎหมาย ${autoCheck.matchedKeywords.length}/${autoCheck.totalKeywords}`}
                  </div>
                  {autoCheck.matchedKeywords.length > 0 && (
                    <div className="text-[11px] text-ink-muted">
                      คำสำคัญที่พบในคำตอบ: {autoCheck.matchedKeywords.join(', ')}
                    </div>
                  )}
                </div>
              )}

              <div className="text-xs text-ink leading-relaxed">
                <strong>แนววินิจฉัย: </strong>
                {question.modelAnswer.holding}
              </div>

              <div className="rounded-lg bg-paper p-2.5 text-xs text-ink-secondary">
                <strong>ข้อสังเกตห้องสอบ: </strong>
                {question.modelAnswer.summaryTip}
              </div>

              {primarySectionText && (
                <div className="font-law border-l-2 border-hairline pl-3 text-xs text-ink-secondary leading-relaxed">
                  <div className="font-sans font-bold text-ink mb-1">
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
                    className="min-h-[32px] px-2.5 py-1 rounded-md border border-hairline bg-paper text-xs font-medium text-ink"
                  >
                    อ่าน {secId.replace('-', ' ม.')}
                  </button>
                ))}
              </div>

              <div className="space-y-2 pt-2 border-t border-hairline">
                {[
                  'อ้างเลขมาตราหลัก / มาตราพ่วงถูกต้อง',
                  'ปรับข้อเท็จจริงครบตามองค์ประกอบ',
                  'สรุปผลตรงตามแนวคำพิพากษาศาลฎีกา'
                ].map((label, idx) => (
                  <label key={idx} className="flex items-center gap-2 text-xs text-ink cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checks[idx]}
                      onChange={(e) => {
                        const next: [boolean, boolean, boolean] = [...checks] as [boolean, boolean, boolean];
                        next[idx] = e.target.checked;
                        setChecks(next);
                      }}
                      className="rounded accent-accent"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>

              <button
                onClick={handleMarkPassedAndNext}
                className="min-h-[40px] w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-ink py-2.5 text-xs font-semibold text-paper"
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
