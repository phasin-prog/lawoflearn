import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, RefreshCw, XCircle } from 'lucide-react';
import type { CodeMeta } from '../types';
import { db } from '../lib/db';
import { loadLawShard } from '../lib/dataLoader';
import { generateMcqQuestions, type McqQuestion } from '../lib/mcq';
import { aggregateAttempts } from '../lib/analytics';
import { formatLawFullName, formatSectionRef } from '../lib/lawLabels';

/** ป้ายชุดข้อมูลตัวบทเป็นภาษาไทย (ชื่อรหัสชุด ccc-b1 ฯลฯ ไม่แสดงให้ผู้ใช้เห็น) */
const CCC_SHARD_LABELS: Record<string, string> = {
  'ccc-b1': 'ป.พ.พ. มาตรา 1 ถึง 193',
  'ccc-b2': 'ป.พ.พ. มาตรา 194 ถึง 452',
  'ccc-b3a': 'ป.พ.พ. มาตรา 453 ถึง 1011',
  'ccc-b3b': 'ป.พ.พ. มาตรา 1012 ถึง 1297',
  'ccc-b4': 'ป.พ.พ. มาตรา 1298 ถึง 1434',
  'ccc-b5': 'ป.พ.พ. มาตรา 1435 ถึง 1598',
  'ccc-b6': 'ป.พ.พ. มาตรา 1599 ถึงจบประมวล'
};

function shardLabel(code: string, shard: string): string {
  return CCC_SHARD_LABELS[shard] ?? formatLawFullName(code);
}

interface QuizPracticeProps {
  codes: CodeMeta[];
  shardManifest: Record<string, string[]>;
  onOpenSection: (sectionId: string) => void;
}

/**
 * ข้อสอบปรนัย (PRD §4.5A) สร้างจากตัวบทในเครื่องทั้งหมด · ไม่มี API
 * บันทึกทุกคำตอบลง IndexedDB เพื่อวิเคราะห์หัวข้อที่ยังไม่แม่น (aggregateAttempts)
 */
export function QuizPractice({ codes, shardManifest, onOpenSection }: QuizPracticeProps) {
  const [code, setCode] = useState(codes[0]?.code || 'ccc');
  const shards = useMemo(() => shardManifest[code] || [code], [shardManifest, code]);
  const [shard, setShard] = useState(shards[0] || code);
  const [questions, setQuestions] = useState<McqQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionResults, setSessionResults] = useState<{ sectionId: string; correct: boolean }[]>(
    []
  );
  const [weakList, setWeakList] = useState<{ sectionId: string; wrong: number; total: number }[]>(
    []
  );

  useEffect(() => {
    setShard((shardManifest[code] || [code])[0] || code);
  }, [code, shardManifest]);

  async function refreshWeak() {
    const all = await db.examAttempts.toArray();
    setWeakList(aggregateAttempts(all).weakSections.slice(0, 8));
  }

  useEffect(() => {
    void refreshWeak();
  }, []);

  async function startQuiz() {
    setLoading(true);
    setError(null);
    try {
      const sections = await loadLawShard(shard);
      const generated = generateMcqQuestions(sections, {
        count: 10,
        seed: `${shard}-${Date.now()}`
      });
      if (generated.length === 0) {
        setError('มาตราในชุดข้อมูลนี้มีข้อความสั้นเกินไปสำหรับสร้างข้อสอบ · ลองเลือกชุดข้อมูลอื่น');
        setQuestions([]);
        return;
      }
      setQuestions(generated);
      setIndex(0);
      setSelectedId(null);
      setSessionResults([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'โหลดข้อมูลไม่สำเร็จ');
      setQuestions([]);
    } finally {
      setLoading(false);
    }
  }

  const current = questions[index] as McqQuestion | undefined;

  async function answer(optionId: string, isCorrect: boolean) {
    if (selectedId || !current) return;
    setSelectedId(optionId);
    setSessionResults((prev) => [...prev, { sectionId: current.sectionId, correct: isCorrect }]);
    await db.examAttempts.add({
      id: `${current.id}-${Date.now()}`,
      sectionId: current.sectionId,
      code: current.code,
      questionKind: current.kind,
      correct: isCorrect,
      answeredAt: Date.now()
    });
    await refreshWeak();
  }

  const sessionCorrect = sessionResults.filter((r) => r.correct).length;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-hairline bg-surface p-4 space-y-3">
        <h3 className="text-sm font-bold text-ink">ฝึกข้อสอบปรนัยจากตัวบท</h3>
        <p className="text-xs leading-relaxed text-ink-secondary">
          ข้อสอบสร้างจากมาตราในชุดข้อมูลที่เลือก (สลับโจทย์ระบุมาตรา / ระบุข้อความตัวบท)
          คำตอบทุกข้อถูกบันทึกในเครื่องเพื่อสรุปหัวข้อที่ยังไม่แม่น
        </p>
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-xs text-ink-secondary">
            ประมวล
            <select
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="mt-1 block min-h-[36px] rounded-lg border border-hairline bg-paper px-2.5 py-1.5 text-xs text-ink"
            >
              {codes.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.shortName} ({c.totalSections.toLocaleString()} มาตรา)
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-ink-secondary">
            ชุดข้อมูล
            <select
              value={shard}
              onChange={(e) => setShard(e.target.value)}
              className="mt-1 block min-h-[36px] rounded-lg border border-hairline bg-paper px-2.5 py-1.5 text-xs text-ink"
            >
              {shards.map((s) => (
                <option key={s} value={s}>
                  {shardLabel(code, s)}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => void startQuiz()}
            disabled={loading}
            className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold text-on-accent disabled:opacity-60"
          >
            <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
            {loading ? 'กำลังสร้างข้อสอบ…' : 'สุ่มชุดข้อสอบ 10 ข้อ'}
          </button>
        </div>
        {error && <p className="text-xs font-medium text-accent">{error}</p>}
      </div>

      {current && (
        <div className="rounded-xl border border-hairline bg-surface p-4 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <p className="tabular-nums text-xs text-ink-muted">
              ข้อ {index + 1} / {questions.length} · ถูกแล้ว {sessionCorrect} ข้อ
            </p>
            <button
              type="button"
              onClick={() => onOpenSection(current.sectionId)}
              className="inline-flex min-h-[32px] items-center text-xs font-semibold text-accent hover:underline"
            >
              เปิด{formatSectionRef(current.sectionId)}
            </button>
          </div>

          <p className="font-law whitespace-pre-wrap text-[15px] leading-relaxed text-ink">
            {current.prompt}
          </p>

          <div className="space-y-2">
            {current.options.map((opt) => {
              const isChosen = selectedId === opt.id;
              const reveal = selectedId !== null;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={reveal}
                  onClick={() => void answer(opt.id, opt.isCorrect)}
                  className={`flex min-h-[44px] w-full items-start gap-2 rounded-lg border px-3.5 py-2.5 text-left text-sm leading-relaxed transition ${
                    reveal && opt.isCorrect
                      ? 'border-success bg-success/10 font-medium text-ink'
                      : reveal && isChosen
                        ? 'border-accent bg-accent-subtle text-ink'
                        : 'border-hairline bg-paper text-ink-secondary hover:border-accent/50'
                  }`}
                >
                  {reveal && opt.isCorrect ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  ) : reveal && isChosen ? (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  ) : (
                    <span className="mt-0.5 h-4 w-4 shrink-0" />
                  )}
                  <span className={current.kind === 'identify-text' ? 'font-law text-[15px]' : ''}>
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>

          {selectedId && (
            <div className="space-y-3">
              <div className="rounded-lg border border-hairline bg-paper p-3.5">
                <p className="text-xs font-semibold text-ink-secondary">
                  ตัวบทที่ถูกต้อง · {formatSectionRef(current.sectionId)}
                </p>
                <p className="font-law mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-ink">
                  {current.explanation}
                </p>
              </div>
              {index + 1 < questions.length ? (
                <button
                  type="button"
                  onClick={() => {
                    setIndex((i) => i + 1);
                    setSelectedId(null);
                  }}
                  className="min-h-[40px] rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-paper hover:opacity-90"
                >
                  ข้อถัดไป
                </button>
              ) : (
                <p className="text-sm font-semibold text-ink">
                  จบชุดข้อสอบ · ตอบถูก {sessionCorrect} / {questions.length} ข้อ
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {weakList.length > 0 && (
        <div className="rounded-xl border border-hairline bg-surface p-4">
          <h3 className="text-sm font-bold text-ink">มาตราที่ยังไม่แม่น (จากประวัติทั้งหมด)</h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {weakList.map((w) => (
              <button
                key={w.sectionId}
                type="button"
                onClick={() => onOpenSection(w.sectionId)}
                className="min-h-[32px] rounded-md border border-hairline bg-paper px-2.5 py-1 text-xs font-medium text-ink-secondary hover:border-accent hover:text-accent"
              >
                {formatSectionRef(w.sectionId)} · ผิด {w.wrong}/{w.total} ครั้ง
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
