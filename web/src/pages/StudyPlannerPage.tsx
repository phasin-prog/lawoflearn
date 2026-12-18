import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import type { RouteKey } from '../app/navigation';
import type { RUCourse } from '../types';
import {
  db,
  recordStudySession,
  type CoursePlanStatus,
  type GradeRecord,
  type StudyPlanItem
} from '../lib/db';
import { toLocalDateKey } from '../lib/learningEngine';
import { computePlanTotals, upcomingExams } from '../lib/planner';
import { computeGpa, formatGpa, GRADE_OPTIONS } from '../lib/grades';

interface StudyPlannerPageProps {
  courses: RUCourse[];
  onNavigate: (route: RouteKey) => void;
}

const PLAN_YEARS = [
  { year: 1, credits: 48, cumulative: 48 },
  { year: 2, credits: 44, cumulative: 92 },
  { year: 3, credits: 30, cumulative: 122 },
  { year: 4, credits: 18, cumulative: 140 }
];

const TOTAL_CREDITS = PLAN_YEARS.reduce((sum, y) => sum + y.credits, 0);

const STATUS_CYCLE: CoursePlanStatus[] = ['planned', 'enrolled', 'passed'];

const STATUS_META: Record<
  CoursePlanStatus,
  { label: string; cls: string }
> = {
  planned: {
    label: 'ยังไม่ลง',
    cls: 'border-hairline bg-paper text-ink-muted'
  },
  enrolled: {
    label: 'กำลังเรียน',
    cls: 'border-accent/40 bg-accent-subtle text-accent'
  },
  passed: {
    label: 'สอบผ่าน',
    cls: 'border-ink bg-ink text-paper'
  }
};

const PRESETS = [
  { key: '25', label: 'โฟกัส 25 นาที', seconds: 25 * 60, isBreak: false },
  { key: '50', label: 'อ่านลึก 50 นาที', seconds: 50 * 60, isBreak: false },
  { key: '5', label: 'พักสมอง 5 นาที', seconds: 5 * 60, isBreak: true }
] as const;

export function StudyPlannerPage({ courses, onNavigate }: StudyPlannerPageProps) {
  const [statusMap, setStatusMap] = useState<Record<string, CoursePlanStatus>>({});
  const [yearFilter, setYearFilter] = useState<number | 'ALL'>('ALL');

  // แผนของฉัน: จัดวิชาลงปี/ภาคเอง (หน่วยกิตคำนวณจากรายวิชาจริง)
  const [planItems, setPlanItems] = useState<StudyPlanItem[]>([]);
  const [planCourse, setPlanCourse] = useState(courses[0]?.code || 'LAW1101');
  const [planYear, setPlanYear] = useState(1);
  const [planSem, setPlanSem] = useState(1);
  const [planExamDate, setPlanExamDate] = useState('');
  const [planMsg, setPlanMsg] = useState<string | null>(null);

  // บันทึกเกรดและคำนวณเกรดเฉลี่ย (เก็บในเครื่อง)
  const [gradeRecords, setGradeRecords] = useState<GradeRecord[]>([]);
  const [gradeCourse, setGradeCourse] = useState(courses[0]?.code || 'LAW1101');
  const [gradeCredits, setGradeCredits] = useState(courses[0]?.credits ?? 3);
  const [gradeValue, setGradeValue] = useState<string>('A');
  const [gradeTerm, setGradeTerm] = useState('1/2569');
  const [gradeMsg, setGradeMsg] = useState<string | null>(null);

  // Focus Timer (Distributed Practice / Pomodoro)
  const [presetKey, setPresetKey] = useState<'25' | '50' | '5'>('25');
  const [focusCourse, setFocusCourse] = useState<string>(courses[0]?.code || 'LAW1101');
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [running, setRunning] = useState<boolean>(false);
  const [todayMinutes, setTodayMinutes] = useState<number>(0);
  const [timerNotice, setTimerNotice] = useState<string | null>(null);
  const startedSecondsRef = useRef<number>(25 * 60);

  async function loadPlannerData() {
    const [plans, sessions, myPlan, grades] = await Promise.all([
      db.coursePlans.toArray(),
      db.studySessions.where('dateKey').equals(toLocalDateKey()).toArray(),
      db.studyPlanItems.toArray(),
      db.gradeRecords.toArray()
    ]);
    setGradeRecords(grades.sort((a, b) => a.termLabel.localeCompare(b.termLabel)));
    setPlanItems(myPlan.sort((a, b) => a.year - b.year || a.semester - b.semester));
    const map: Record<string, CoursePlanStatus> = {};
    for (const p of plans) map[p.courseCode] = p.status;
    setStatusMap(map);
    setTodayMinutes(sessions.reduce((sum, s) => sum + s.minutes, 0));
  }

  useEffect(() => {
    loadPlannerData().catch(console.error);
  }, []);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setRunning(false);
          const preset = PRESETS.find((p) => p.key === presetKey);
          if (preset && !preset.isBreak) {
            const mins = Math.round(preset.seconds / 60);
            recordStudySession(mins, 'pomodoro', focusCourse)
              .then(() => {
                setTodayMinutes((m) => m + mins);
                setTimerNotice(`บันทึกเวลาโฟกัส ${mins} นาที (${focusCourse}) แล้ว · พักสายตา 5 นาที`);
              })
              .catch(console.error);
          } else {
            setTimerNotice('ครบเวลาพักแล้ว พร้อมเริ่มรอบโฟกัสถัดไป');
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, presetKey, focusCourse]);

  function selectPreset(key: '25' | '50' | '5') {
    const p = PRESETS.find((x) => x.key === key)!;
    setRunning(false);
    setPresetKey(key);
    setSecondsLeft(p.seconds);
    startedSecondsRef.current = p.seconds;
    setTimerNotice(null);
  }

  async function logElapsedNow() {
    const elapsedSec = startedSecondsRef.current - secondsLeft;
    const mins = Math.max(1, Math.round(elapsedSec / 60));
    await recordStudySession(mins, 'pomodoro', focusCourse);
    setTodayMinutes((m) => m + mins);
    setRunning(false);
    setTimerNotice(`บันทึกเวลาอ่าน ${mins} นาที (${focusCourse}) ลงเครื่องแล้ว`);
  }

  async function cycleCourseStatus(courseCode: string) {
    const current = statusMap[courseCode] || 'planned';
    const next = STATUS_CYCLE[(STATUS_CYCLE.indexOf(current) + 1) % STATUS_CYCLE.length];
    setStatusMap((prev) => ({ ...prev, [courseCode]: next }));
    await db.coursePlans.put({
      courseCode,
      status: next,
      updatedAt: Date.now()
    });
  }

  const creditSummary = useMemo(() => {
    let passed = 0;
    let enrolled = 0;
    let totalTracked = 0;
    for (const c of courses) {
      totalTracked += c.credits;
      const st = statusMap[c.code] || 'planned';
      if (st === 'passed') passed += c.credits;
      else if (st === 'enrolled') enrolled += c.credits;
    }
    return { passed, enrolled, totalTracked };
  }, [courses, statusMap]);

  const coursesByCode = useMemo(() => {
    const map: Record<string, { credits: number }> = {};
    for (const c of courses) map[c.code] = { credits: c.credits };
    return map;
  }, [courses]);

  const planTotals = useMemo(
    () => computePlanTotals(planItems, coursesByCode),
    [planItems, coursesByCode]
  );

  const planUpcomingExams = useMemo(
    () => upcomingExams(planItems, Date.now(), 5),
    [planItems]
  );

  async function addPlanItem() {
    if (planItems.some((p) => p.courseCode === planCourse)) {
      setPlanMsg(`${planCourse} อยู่ในแผนแล้ว · ลบรายการเดิมก่อนหากต้องการย้ายปี/ภาค`);
      return;
    }
    const examDate = planExamDate ? new Date(`${planExamDate}T00:00:00`).getTime() : undefined;
    const item: StudyPlanItem = {
      id: `${planCourse}-${planYear}-${planSem}`,
      courseCode: planCourse,
      year: planYear,
      semester: planSem,
      examDate,
      createdAt: Date.now()
    };
    await db.studyPlanItems.put(item);
    setPlanItems((prev) =>
      [...prev, item].sort((a, b) => a.year - b.year || a.semester - b.semester)
    );
    setPlanMsg(`เพิ่ม ${planCourse} ลงแผนปีที่ ${planYear} ภาค ${planSem} แล้ว`);
  }

  async function removePlanItem(id: string) {
    await db.studyPlanItems.delete(id);
    setPlanItems((prev) => prev.filter((p) => p.id !== id));
  }

  const courseTitle = (code: string) => courses.find((c) => c.code === code)?.title ?? code;

  const gpaSummary = useMemo(() => computeGpa(gradeRecords), [gradeRecords]);

  function onGradeCourseChange(code: string) {
    setGradeCourse(code);
    const course = courses.find((c) => c.code === code);
    if (course) setGradeCredits(course.credits);
  }

  async function addGradeRecord() {
    if (!gradeTerm.trim()) {
      setGradeMsg('กรุณากรอกภาคเรียน/ปีการศึกษา เช่น 1/2569');
      return;
    }
    if (!Number.isInteger(gradeCredits) || gradeCredits < 0 || gradeCredits > 12) {
      setGradeMsg('หน่วยกิตต้องเป็นจำนวนเต็ม 0 ถึง 12');
      return;
    }
    const rec: GradeRecord = {
      id: `${gradeCourse}-${gradeTerm.trim()}-${Date.now()}`,
      courseCode: gradeCourse,
      credits: gradeCredits,
      grade: gradeValue,
      termLabel: gradeTerm.trim(),
      createdAt: Date.now()
    };
    await db.gradeRecords.put(rec);
    setGradeRecords((prev) =>
      [...prev, rec].sort((a, b) => a.termLabel.localeCompare(b.termLabel))
    );
    setGradeMsg(`บันทึกผล ${gradeCourse} เกรด ${gradeValue} (${gradeTerm.trim()}) แล้ว`);
  }

  async function removeGradeRecord(id: string) {
    await db.gradeRecords.delete(id);
    setGradeRecords((prev) => prev.filter((r) => r.id !== id));
  }

  const filteredCourses = useMemo(
    () => (yearFilter === 'ALL' ? courses : courses.filter((c) => c.year === yearFilter)),
    [courses, yearFilter]
  );

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const progressPct = Math.min(100, Math.round((creditSummary.passed / TOTAL_CREDITS) * 100));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-ink">แผนการเรียน &amp; โฟกัสการอ่าน</h1>
        <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
          ติดตามความคืบหน้าหน่วยกิตรายวิชาควบคู่กับการแบ่งรอบอ่านแบบกระจายเวลา (Distributed Practice)
        </p>
      </div>

      {/* Section 1: Cognitive Focus Timer (Pomodoro · 100% Offline) */}
      <section className="rounded-xl border border-hairline bg-surface p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Timer className="h-4 w-4 text-accent" strokeWidth={1.75} />
            <h2 className="text-sm font-bold text-ink">ตัวจับเวลาโฟกัส</h2>
          </div>
          <span className="tabular-nums text-xs text-ink-muted">
            สะสมวันนี้ <strong className="text-ink">{todayMinutes}</strong> นาที
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => selectPreset(p.key)}
              className={`min-h-[34px] rounded-md border px-3 py-1 text-xs font-semibold transition ${
                presetKey === p.key
                  ? 'border-ink bg-ink text-paper'
                  : 'border-hairline bg-paper text-ink-secondary hover:border-accent'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-3 rounded-xl border border-hairline bg-paper p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="tabular-nums text-4xl font-bold tracking-tight text-ink">
              {mm}:{ss}
            </div>
            <div className="mt-2">
              <label className="sr-only" htmlFor="focus-course-select">
                เลือกวิชาที่กำลังอ่าน
              </label>
              <select
                id="focus-course-select"
                value={focusCourse}
                onChange={(e) => setFocusCourse(e.target.value)}
                className="min-h-[34px] rounded-lg border border-hairline bg-surface px-2.5 py-1 text-xs text-ink"
              >
                {courses.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} · {c.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setTimerNotice(null);
                setRunning((r) => !r);
              }}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-on-accent"
            >
              {running ? (
                <>
                  <Pause className="h-4 w-4" strokeWidth={1.75} />
                  พักชั่วคราว
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" strokeWidth={1.75} />
                  เริ่มจับเวลา
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => selectPreset(presetKey)}
              aria-label="รีเซ็ตเวลา"
              className="min-h-[40px] inline-flex items-center gap-1 rounded-lg border border-hairline bg-surface px-3 py-2 text-xs font-semibold text-ink-secondary hover:border-accent"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
              รีเซ็ต
            </button>

            {startedSecondsRef.current - secondsLeft >= 60 && (
              <button
                type="button"
                onClick={logElapsedNow}
                className="min-h-[40px] inline-flex items-center gap-1 rounded-lg bg-ink px-3 py-2 text-xs font-semibold text-paper"
              >
                <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                บันทึกเวลาที่อ่าน
              </button>
            )}
          </div>
        </div>

        {timerNotice && (
          <p className="text-xs font-semibold text-success">{timerNotice}</p>
        )}
      </section>

      {/* Section 2: Interactive Course Status & Credit Tracker */}
      <section className="rounded-xl border border-hairline bg-surface p-4 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-ink">ติดตามสถานะรายวิชาหลัก</h2>
            <p className="mt-0.5 text-[11px] text-ink-muted">
              แตะปุ่มสถานะด้านขวาเพื่อสลับ: ยังไม่ลง → กำลังเรียน → สอบผ่าน
            </p>
          </div>
          <div className="tabular-nums text-xs text-ink-secondary">
            ผ่านแล้ว <strong className="text-ink">{creditSummary.passed}</strong> · กำลังเรียน{' '}
            <strong className="text-accent">{creditSummary.enrolled}</strong> / {TOTAL_CREDITS} นก.
          </div>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-subtle">
          <div
            className="h-full bg-accent transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['ALL', 1, 2, 3, 4] as const).map((yr) => (
            <button
              key={String(yr)}
              type="button"
              onClick={() => setYearFilter(yr)}
              className={`min-h-[32px] rounded-md border px-2.5 py-1 text-xs font-semibold transition ${
                yearFilter === yr
                  ? 'border-ink bg-ink text-paper'
                  : 'border-hairline bg-paper text-ink-secondary hover:border-accent'
              }`}
            >
              {yr === 'ALL' ? 'ทุกชั้นปี' : `ปีที่ ${yr}`}
            </button>
          ))}
        </div>

        <div className="divide-y divide-hairline rounded-lg border border-hairline bg-paper">
          {filteredCourses.map((course) => {
            const st = statusMap[course.code] || 'planned';
            const meta = STATUS_META[st];
            return (
              <div
                key={course.code}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="text-xs font-bold text-accent">{course.code}</span>
                    <span className="tabular-nums text-[11px] text-ink-muted">
                      ปี {course.year} เทอม {course.semester} · {course.credits} นก.
                    </span>
                  </div>
                  <p className="truncate text-xs font-semibold text-ink">{course.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => cycleCourseStatus(course.code)}
                  className={`min-h-[34px] shrink-0 rounded-md border px-3 py-1 text-xs font-semibold transition ${meta.cls}`}
                >
                  {meta.label}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2.5: แผนของฉัน · จัดวิชาลงปี/ภาคเอง หน่วยกิตคำนวณจากรายวิชาจริง */}
      <section className="rounded-xl border border-hairline bg-surface p-4 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-ink">แผนของฉัน (จัดวิชาลงปี/ภาคเอง)</h2>
          <p className="mt-0.5 text-[11px] leading-relaxed text-ink-muted">
            หน่วยกิตคำนวณจากรายวิชาที่เลือกจริง เทียบเป้าหมายอ้างอิงรายปีตามแผน 2+2 (PRD §15:
            48/44/30/18) · ตัวเลขรายปีเป็นเพียงกรอบอ้างอิง ต้องตรวจสอบระเบียบฉบับใช้จริง
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <label className="text-xs text-ink-secondary">
            รายวิชา
            <select
              value={planCourse}
              onChange={(e) => setPlanCourse(e.target.value)}
              className="mt-1 block min-h-[36px] rounded-lg border border-hairline bg-paper px-2.5 py-1.5 text-xs text-ink"
            >
              {courses.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} · {c.title} ({c.credits} นก.)
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-ink-secondary">
            ปีที่
            <select
              value={planYear}
              onChange={(e) => setPlanYear(Number(e.target.value))}
              className="mt-1 block min-h-[36px] rounded-lg border border-hairline bg-paper px-2.5 py-1.5 text-xs text-ink"
            >
              {[1, 2, 3, 4].map((y) => (
                <option key={y} value={y}>
                  ปี {y}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-ink-secondary">
            ภาค
            <select
              value={planSem}
              onChange={(e) => setPlanSem(Number(e.target.value))}
              className="mt-1 block min-h-[36px] rounded-lg border border-hairline bg-paper px-2.5 py-1.5 text-xs text-ink"
            >
              {[1, 2].map((s) => (
                <option key={s} value={s}>
                  ภาค {s}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-ink-secondary">
            วันสอบ (ไม่บังคับ)
            <input
              type="date"
              value={planExamDate}
              onChange={(e) => setPlanExamDate(e.target.value)}
              className="mt-1 block min-h-[36px] rounded-lg border border-hairline bg-paper px-2.5 py-1.5 text-xs text-ink"
            />
          </label>
          <button
            type="button"
            onClick={() => void addPlanItem()}
            className="min-h-[36px] rounded-lg bg-ink px-3.5 py-2 text-xs font-semibold text-paper hover:opacity-90"
          >
            เพิ่มลงแผน
          </button>
        </div>

        {planMsg && <p className="text-xs font-medium text-accent">{planMsg}</p>}

        <p className="tabular-nums text-xs text-ink-secondary">
          รวมในแผน <strong className="text-ink">{planTotals.totalCredits}</strong> /{' '}
          {140} นก. ({planTotals.uniqueCourseCount} วิชา)
          {planUpcomingExams.length > 0 && (
            <>
              {' '}· สอบครั้งถัดไป: {courseTitle(planUpcomingExams[0].courseCode)} วันที่{' '}
              {new Date(planUpcomingExams[0].examDate ?? 0).toLocaleDateString('th-TH')}
            </>
          )}
        </p>

        <div className="grid gap-2 sm:grid-cols-2">
          {planTotals.byYear.map((y) => (
            <div key={y.year} className="rounded-lg border border-hairline bg-paper px-3 py-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-semibold text-ink">ปีที่ {y.year}</span>
                <span className="tabular-nums text-[11px] text-ink-muted">
                  {y.credits} / {y.targetCredits} นก. ({y.courseCount} วิชา) · เหลือ{' '}
                  {Math.max(0, -y.delta)}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-subtle">
                <div
                  className="h-full bg-accent"
                  style={{ width: `${Math.min(100, (y.credits / y.targetCredits) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        {planItems.length > 0 ? (
          <ul className="divide-y divide-hairline rounded-lg border border-hairline bg-paper">
            {planItems.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <div className="min-w-0">
                  <span className="text-xs font-bold text-accent">{item.courseCode}</span>{' '}
                  <span className="tabular-nums text-[11px] text-ink-muted">
                    ปี {item.year} ภาค {item.semester} ·{' '}
                    {coursesByCode[item.courseCode]?.credits ?? '?'} นก.
                    {item.examDate
                      ? ` · สอบ ${new Date(item.examDate).toLocaleDateString('th-TH')}`
                      : ''}
                  </span>
                  <p className="truncate text-xs text-ink-secondary">
                    {courseTitle(item.courseCode)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void removePlanItem(item.id)}
                  className="min-h-[34px] shrink-0 rounded-md border border-hairline px-2.5 py-1 text-xs font-medium text-ink-secondary hover:border-accent hover:text-accent"
                >
                  นำออก
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-ink-muted">
            ยังไม่มีวิชาในแผนส่วนตัว · เลือกรายวิชาและปี/ภาคด้านบนเพื่อเริ่มวางแผน
          </p>
        )}
      </section>

      {/* บันทึกเกรดและคำนวณเกรดเฉลี่ย: เกรด I และ W ไม่นับในเกรดเฉลี่ย */}
      <section className="rounded-xl border border-hairline bg-surface p-4 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-ink">บันทึกเกรดและคำนวณเกรดเฉลี่ย</h2>
          <p className="mt-0.5 text-[11px] leading-relaxed text-ink-muted">
            เกณฑ์แต้มต่อหน่วยกิต: A=4.0, B+=3.5, B=3.0, C+=2.5, C=2.0, D+=1.5, D=1.0, F=0 ·
            เกรด I (รอผล) และ W (ถอน) ไม่นับในเกรดเฉลี่ย ข้อมูลทั้งหมดอยู่ในเครื่องนี้
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <label className="text-xs text-ink-secondary">
            รายวิชา
            <select
              value={gradeCourse}
              onChange={(e) => onGradeCourseChange(e.target.value)}
              className="mt-1 block min-h-[36px] rounded-lg border border-hairline bg-paper px-2.5 py-1.5 text-xs text-ink"
            >
              {courses.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} · {c.title}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-ink-secondary">
            เกรด
            <select
              value={gradeValue}
              onChange={(e) => setGradeValue(e.target.value)}
              className="mt-1 block min-h-[36px] rounded-lg border border-hairline bg-paper px-2.5 py-1.5 text-xs text-ink"
            >
              {GRADE_OPTIONS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-ink-secondary">
            หน่วยกิต
            <input
              type="number"
              min={0}
              max={12}
              value={gradeCredits}
              onChange={(e) => setGradeCredits(Number(e.target.value))}
              className="mt-1 block min-h-[36px] w-20 rounded-lg border border-hairline bg-paper px-2.5 py-1.5 text-xs text-ink"
            />
          </label>
          <label className="text-xs text-ink-secondary">
            ภาคเรียน/ปีการศึกษา
            <input
              value={gradeTerm}
              onChange={(e) => setGradeTerm(e.target.value)}
              placeholder="เช่น 1/2569"
              className="mt-1 block min-h-[36px] w-28 rounded-lg border border-hairline bg-paper px-2.5 py-1.5 text-xs text-ink"
            />
          </label>
          <button
            type="button"
            onClick={() => void addGradeRecord()}
            className="min-h-[36px] rounded-lg bg-ink px-3.5 py-2 text-xs font-semibold text-paper hover:opacity-90"
          >
            บันทึกเกรด
          </button>
        </div>

        {gradeMsg && <p className="text-xs font-medium text-accent">{gradeMsg}</p>}

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-lg border border-hairline bg-paper px-3 py-2.5 text-center">
            <p className="tabular-nums text-xl font-bold text-accent">
              {formatGpa(gpaSummary.gpa)}
            </p>
            <p className="text-[11px] text-ink-muted">เกรดเฉลี่ยรวม</p>
          </div>
          <div className="rounded-lg border border-hairline bg-paper px-3 py-2.5 text-center">
            <p className="tabular-nums text-xl font-bold text-ink">{gpaSummary.countedCredits}</p>
            <p className="text-[11px] text-ink-muted">หน่วยกิตที่นับเกรด</p>
          </div>
          <div className="rounded-lg border border-hairline bg-paper px-3 py-2.5 text-center">
            <p className="tabular-nums text-xl font-bold text-success">
              {gpaSummary.earnedCredits}
            </p>
            <p className="text-[11px] text-ink-muted">หน่วยกิตที่ผ่าน</p>
          </div>
        </div>

        {gpaSummary.byTerm.length > 0 && (
          <p className="tabular-nums text-xs text-ink-secondary">
            แยกตามภาค:{' '}
            {gpaSummary.byTerm
              .map((t) => `${t.termLabel} = ${formatGpa(t.gpa)} (${t.countedCredits} นก.)`)
              .join(' · ')}
          </p>
        )}

        {gradeRecords.length > 0 ? (
          <ul className="divide-y divide-hairline rounded-lg border border-hairline bg-paper">
            {gradeRecords.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <div className="min-w-0">
                  <span className="text-xs font-bold text-accent">{r.courseCode}</span>{' '}
                  <span className="tabular-nums text-[11px] text-ink-muted">
                    {r.termLabel} · {r.credits} นก.
                  </span>
                  <p className="truncate text-xs text-ink-secondary">
                    {courses.find((c) => c.code === r.courseCode)?.title ?? r.courseCode}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="tabular-nums rounded-md border border-hairline bg-surface px-2 py-1 text-xs font-bold text-ink">
                    {r.grade}
                  </span>
                  <button
                    type="button"
                    onClick={() => void removeGradeRecord(r.id)}
                    className="min-h-[32px] rounded-md border border-hairline px-2 py-1 text-xs font-medium text-ink-secondary hover:border-accent hover:text-accent"
                  >
                    ลบ
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-ink-muted">
            ยังไม่มีผลการเรียนที่บันทึก — เลือกรายวิชาและเกรดด้านบนเพื่อเริ่มคำนวณเกรดเฉลี่ย
          </p>
        )}
      </section>

      {/* Section 3: 2+2 Reference Structure Table */}
      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-bold text-ink">โครงสร้างอ้างอิงแผน 2+2 ปี ({TOTAL_CREDITS} หน่วยกิต)</h2>
          <p className="mt-0.5 text-xs text-ink-secondary">
            ช่วง Pre-Degree 92 หน่วยกิต และภาคปกติ 48 หน่วยกิต
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border border-hairline bg-surface">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-hairline bg-subtle/60 text-left">
                <th scope="col" className="px-4 py-3 font-semibold text-ink-secondary">
                  ปีการศึกษา
                </th>
                <th scope="col" className="px-4 py-3 text-right font-semibold text-ink-secondary">
                  หน่วยกิตรายปี
                </th>
                <th scope="col" className="px-4 py-3 text-right font-semibold text-ink-secondary">
                  สะสม
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {PLAN_YEARS.map((y) => (
                <tr key={y.year}>
                  <td className="px-4 py-3 text-ink">ปีที่ {y.year}</td>
                  <td className="tabular-nums px-4 py-3 text-right text-ink">{y.credits}</td>
                  <td className="tabular-nums px-4 py-3 text-right font-medium text-ink-secondary">
                    {y.cumulative}
                  </td>
                </tr>
              ))}
              <tr className="bg-subtle/60">
                <td className="px-4 py-3 font-semibold text-ink">รวม</td>
                <td className="tabular-nums px-4 py-3 text-right font-semibold text-ink">
                  {TOTAL_CREDITS}
                </td>
                <td className="tabular-nums px-4 py-3 text-right font-semibold text-accent">
                  {TOTAL_CREDITS}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="rounded-xl border border-hairline bg-surface p-4 text-xs leading-relaxed text-ink-secondary">
          <p className="font-semibold text-ink">หมายเหตุการตรวจสอบ</p>
          <p className="mt-1">
            ตัวเลขโครงสร้างรายปีเป็นแนวทางอ้างอิง โปรดตรวจสอบเงื่อนไขเทียบโอน เกียรตินิยม
            และกำหนดการสอบตามประกาศคณะนิติศาสตร์ ม.รามคำแหง ฉบับปีการศึกษาที่ลงทะเบียนจริงเสมอ
          </p>
          <button
            onClick={() => onNavigate('curriculum')}
            className="mt-3 min-h-[36px] rounded-lg bg-ink px-3.5 py-2 text-xs font-semibold text-paper transition hover:opacity-90"
          >
            ดูหลักสูตรและรายวิชาทั้งหมด
          </button>
        </div>
      </section>
    </div>
  );
}
