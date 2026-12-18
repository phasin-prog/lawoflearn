import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Brain,
  Briefcase,
  CalendarClock,
  CalendarRange,
  CheckCircle2,
  Flame,
  FolderKanban,
  GraduationCap,
  PenTool,
  Plus,
  RotateCcw,
  Scale,
  Trash2,
  Trophy
} from 'lucide-react';
import type { RouteKey } from '../app/navigation';
import type { RUCourse } from '../types';
import { db, getDueWeakCaseIds, type ExamSchedule, type StudyProgress } from '../lib/db';
import {
  computeStudyStreak,
  daysUntilDate,
  estimateRetention,
  getRetentionBand,
  toLocalDateKey
} from '../lib/learningEngine';
import { formatSectionRef } from '../lib/lawLabels';
import { aggregateAttempts, type AttemptStats } from '../lib/analytics';
import { daysUntil, formatDate } from '../lib/workspace';

interface DashboardPageProps {
  courses: RUCourse[];
  totalSections: number;
  curatedCases: number;
  masteredIds: Set<string>;
  onNavigate: (route: RouteKey) => void;
  onOpenSection: (sectionId: string) => void;
  onStartExamMode: (mode: 'generator' | 'cloze' | 'weak') => void;
}

const DAILY_REVIEW_GOAL = 5;

export function DashboardPage({
  courses,
  totalSections,
  curatedCases,
  masteredIds,
  onNavigate,
  onOpenSection,
  onStartExamMode
}: DashboardPageProps) {
  const [progressList, setProgressList] = useState<StudyProgress[]>([]);
  const [weakCaseCount, setWeakCaseCount] = useState(0);
  const [streakDays, setStreakDays] = useState(0);
  const [todayReviews, setTodayReviews] = useState(0);
  const [todayMinutes, setTodayMinutes] = useState(0);
  const [exams, setExams] = useState<ExamSchedule[]>([]);
  const [mcqStats, setMcqStats] = useState<AttemptStats | null>(null);
  const [caseDeadlines, setCaseDeadlines] = useState<
    { id: string; title: string; deadlineAt: number }[]
  >([]);
  const [showAddExam, setShowAddExam] = useState(false);
  const [newCourseCode, setNewCourseCode] = useState(courses[0]?.code || 'LAW1101');
  const [newExamDate, setNewExamDate] = useState('');
  const [newExamNote, setNewExamNote] = useState('');

  async function loadDashboardData() {
    const [prog, weakIds, sessions, schedules, caseRevs, attempts, wsCases] = await Promise.all([
      db.studyProgress.toArray(),
      getDueWeakCaseIds(),
      db.studySessions.toArray(),
      db.examSchedules.orderBy('examDate').toArray(),
      db.caseReviews.toArray(),
      db.examAttempts.toArray(),
      db.workspaceCases.toArray()
    ]);

    setMcqStats(aggregateAttempts(attempts));
    setCaseDeadlines(
      wsCases
        .filter((c) => c.deadlineAt !== undefined && c.status !== 'เสร็จสิ้น')
        .sort((a, b) => (a.deadlineAt ?? 0) - (b.deadlineAt ?? 0))
        .slice(0, 5)
        .map((c) => ({ id: c.id, title: c.title, deadlineAt: c.deadlineAt as number }))
    );

    setProgressList(prog);
    setWeakCaseCount(weakIds.length);
    setExams(schedules);

    const todayKey = toLocalDateKey();
    const reviewedToday = prog.filter((p) => toLocalDateKey(p.lastReviewedAt) === todayKey).length;
    setTodayReviews(reviewedToday);

    const minsToday = sessions
      .filter((s) => s.dateKey === todayKey)
      .reduce((sum, s) => sum + s.minutes, 0);
    setTodayMinutes(minsToday);

    const allTimestamps = [
      ...prog.map((p) => p.lastReviewedAt),
      ...caseRevs.map((c) => c.lastReviewedAt),
      ...sessions.map((s) => s.completedAt)
    ];
    setStreakDays(computeStudyStreak(allTimestamps).streakDays);
  }

  useEffect(() => {
    loadDashboardData().catch(console.error);
  }, [masteredIds.size]);

  const now = Date.now();

  const dueSections = useMemo(() => {
    return progressList
      .filter((p) => (p.nextReviewAt ?? 0) <= now || p.mastery === 0)
      .sort((a, b) => (a.nextReviewAt ?? 0) - (b.nextReviewAt ?? 0));
  }, [progressList, now]);

  const fadingSections = useMemo(() => {
    return progressList
      .map((p) => ({ progress: p, retention: estimateRetention(p, now) }))
      .sort((a, b) => a.retention - b.retention)
      .slice(0, 4);
  }, [progressList, now]);

  const avgRetention = useMemo(() => {
    if (progressList.length === 0) return null;
    const sum = progressList.reduce((acc, p) => acc + estimateRetention(p, now), 0);
    return Math.round(sum / progressList.length);
  }, [progressList, now]);

  const goalPct = Math.min(100, Math.round((todayReviews / DAILY_REVIEW_GOAL) * 100));

  async function handleAddExam(e: React.FormEvent) {
    e.preventDefault();
    if (!newExamDate) return;
    const matched = courses.find((c) => c.code === newCourseCode);
    const entry: ExamSchedule = {
      id: `${newCourseCode}-${Date.now()}`,
      courseCode: newCourseCode,
      title: matched ? matched.title : newCourseCode,
      examDate: newExamDate,
      note: newExamNote.trim() || undefined,
      createdAt: Date.now()
    };
    await db.examSchedules.put(entry);
    setNewExamDate('');
    setNewExamNote('');
    setShowAddExam(false);
    await loadDashboardData();
  }

  async function handleDeleteExam(id: string) {
    await db.examSchedules.delete(id);
    await loadDashboardData();
  }

  const shortcuts: { route: RouteKey; icon: typeof BookOpen; title: string; desc: string }[] = [
    {
      route: 'curriculum',
      icon: GraduationCap,
      title: 'หลักสูตรและรายวิชา',
      desc: 'แผนที่คอร์ส Pre-Degree และมาตราออกสอบบ่อย'
    },
    {
      route: 'planner',
      icon: CalendarRange,
      title: 'แผนการเรียน & จับเวลาอ่าน',
      desc: 'ติดตามหน่วยกิต 140 นก. และตัวจับเวลาโฟกัส'
    },
    {
      route: 'knowledge',
      icon: BookOpen,
      title: 'ประมวลกฎหมาย',
      desc: 'ผังมาตรา ตระกูลมาตรา และผังคำพิพากษาศาลฎีกา'
    },
    {
      route: 'exam',
      icon: PenTool,
      title: 'ฝึกสอบและวินิจฉัย',
      desc: 'โจทย์ตุ๊กตาอิงฎีกา ท่องตัวบทแบบเว้นระยะและติวเขียนตอบ'
    },
    {
      route: 'reasoning',
      icon: Scale,
      title: 'วินิจฉัยกฎหมาย',
      desc: 'แยกประเด็น วางหลัก → ปรับบท → สรุปผล หลายประเด็น'
    },
    {
      route: 'workspace',
      icon: FolderKanban,
      title: 'พื้นที่ทำงานคดี',
      desc: 'แฟ้มคดี เส้นเวลา หลักฐาน และร่างเอกสารในเครื่อง'
    },
    {
      route: 'resources',
      icon: Briefcase,
      title: 'คลังคดีและภาษากฎหมาย',
      desc: `${curatedCases} คดีตัวอย่างจริงเชื่อมตรงมาตรา`
    }
  ];

  return (
    <div className="space-y-6">
      {/* Zone 1: Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink">ภาพรวมการเรียนรู้</h1>
          <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
            ระบบทบทวนความจำระยะยาวแบบเว้นระยะ ผสานการฝึกปรับบทจากงานคดีจริง · ทำงานในเครื่อง 100%
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-surface px-3 py-1.5 text-xs">
          <Flame className="h-4 w-4 text-accent" strokeWidth={1.75} />
          <span className="tabular-nums font-bold text-ink">{streakDays}</span>
          <span className="text-ink-muted">วันต่อเนื่อง</span>
        </div>
      </div>

      {/* Zone 2 (Primary Figure · Gestalt Figure-Ground & Law of Closure): Daily Cognitive Loop */}
      <section
        aria-labelledby="daily-loop-heading"
        className="rounded-xl border border-hairline bg-surface p-4 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="daily-loop-heading" className="text-sm font-bold text-ink">
              วงจรฝึกสมองวันนี้
            </h2>
            <p className="mt-0.5 text-xs text-ink-secondary">
              เป้าหมายวันละ {DAILY_REVIEW_GOAL} มาตรา เพื่อรักษากราฟความจำก่อนสอบ
            </p>
          </div>
          <div className="text-right">
            <span className="tabular-nums text-sm font-bold text-ink">
              {todayReviews}/{DAILY_REVIEW_GOAL}
            </span>
            <span className="ml-1 text-[11px] text-ink-muted">มาตรา</span>
            {todayMinutes > 0 && (
              <span className="tabular-nums ml-2 text-[11px] text-ink-muted">
                · {todayMinutes} นาที
              </span>
            )}
          </div>
        </div>

        {/* Progress Bar (Law of Closure) */}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-subtle">
          <div
            className="h-full bg-accent transition-all duration-300"
            style={{ width: `${goalPct}%` }}
          />
        </div>

        {/* 3 Connected Cognitive Actions (Law of Continuity) */}
        <div className="grid gap-2.5 sm:grid-cols-3">
          <button
            onClick={() => onStartExamMode('cloze')}
            className="flex items-center justify-between gap-2 rounded-lg border border-hairline bg-paper px-3.5 py-3 text-left transition hover:border-accent"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-ink">
                <RotateCcw className="h-3.5 w-3.5 text-accent shrink-0" strokeWidth={1.75} />
                <span>1. ทบทวนตัวบทแบบเว้นระยะ</span>
              </div>
              <p className="tabular-nums mt-0.5 text-[11px] text-ink-muted">
                {dueSections.length > 0
                  ? `ถึงรอบ ${dueSections.length} มาตรา`
                  : 'เริ่มท่องมาตราออกสอบบ่อย'}
              </p>
            </div>
            <ArrowRight className="h-4 w-4 text-ink-muted shrink-0" strokeWidth={1.5} />
          </button>

          <button
            onClick={() => onStartExamMode(weakCaseCount > 0 ? 'weak' : 'generator')}
            className="flex items-center justify-between gap-2 rounded-lg border border-hairline bg-paper px-3.5 py-3 text-left transition hover:border-accent"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-ink">
                <PenTool className="h-3.5 w-3.5 text-accent shrink-0" strokeWidth={1.75} />
                <span>2. ฝึกปรับบทโจทย์ฎีกา</span>
              </div>
              <p className="tabular-nums mt-0.5 text-[11px] text-ink-muted">
                {weakCaseCount > 0 ? `จุดอ่อนรอแก้ ${weakCaseCount} ข้อ` : 'สุ่มโจทย์ตุ๊กตา 3 ขั้น'}
              </p>
            </div>
            <ArrowRight className="h-4 w-4 text-ink-muted shrink-0" strokeWidth={1.5} />
          </button>

          <button
            onClick={() => onNavigate('planner')}
            className="flex items-center justify-between gap-2 rounded-lg border border-hairline bg-paper px-3.5 py-3 text-left transition hover:border-accent"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-ink">
                <CalendarRange className="h-3.5 w-3.5 text-accent shrink-0" strokeWidth={1.75} />
                <span>3. โฟกัสอ่าน 25 นาที</span>
              </div>
              <p className="mt-0.5 text-[11px] text-ink-muted">จับเวลาโฟกัส + เช็กหน่วยกิต</p>
            </div>
            <ArrowRight className="h-4 w-4 text-ink-muted shrink-0" strokeWidth={1.5} />
          </button>
        </div>
      </section>

      {/* Zone 3: Key Metrics (Law of Proximity & Similarity) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-hairline bg-surface p-4">
          <Trophy className="h-4 w-4 text-accent" strokeWidth={1.75} />
          <p className="tabular-nums mt-2 text-2xl font-bold text-ink">
            {masteredIds.size.toLocaleString()}
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">มาตราที่จำได้แล้ว</p>
        </div>

        <div className="rounded-xl border border-hairline bg-surface p-4">
          <Brain className="h-4 w-4 text-accent" strokeWidth={1.75} />
          <p className="tabular-nums mt-2 text-2xl font-bold text-ink">
            {avgRetention !== null ? `${avgRetention}%` : '-'}
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">ความคงทนความจำเฉลี่ย</p>
        </div>

        <div className="rounded-xl border border-hairline bg-surface p-4">
          <RotateCcw className="h-4 w-4 text-accent" strokeWidth={1.75} />
          <p className="tabular-nums mt-2 text-2xl font-bold text-ink">
            {dueSections.length.toLocaleString()}
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">มาตราถึงรอบทบทวน</p>
        </div>

        <div className="rounded-xl border border-hairline bg-surface p-4">
          <BookOpen className="h-4 w-4 text-accent" strokeWidth={1.75} />
          <p className="tabular-nums mt-2 text-2xl font-bold text-ink">
            {totalSections.toLocaleString()}
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">มาตราในฐานความรู้</p>
        </div>
      </div>

      {/* Zone 4: Memory Retention Alerts + Exam Countdown (2-Column Common Region) */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Left: Forgetting Curve / Due Queue */}
        <section className="rounded-xl border border-hairline bg-surface p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-ink">มาตราที่ความจำเริ่มจาง (Forgetting Curve)</h2>
              <p className="text-[11px] text-ink-muted">
                แตะเพื่อเปิดอ่านและทดสอบความจำก่อนลืม
              </p>
            </div>
            {dueSections.length > 0 && (
              <button
                onClick={() => onStartExamMode('cloze')}
                className="min-h-[32px] rounded-md bg-ink px-2.5 py-1 text-[11px] font-semibold text-paper"
              >
                ทบทวนทั้งหมด
              </button>
            )}
          </div>

          {fadingSections.length === 0 ? (
            <div className="rounded-lg border border-dashed border-hairline bg-paper p-4 text-center space-y-2">
              <CheckCircle2 className="mx-auto h-5 w-5 text-ink-muted" strokeWidth={1.5} />
              <p className="text-xs text-ink-secondary">
                ยังไม่มีประวัติทบทวนมาตรา · เริ่มอ่านหรือท่องมาตราแรกเพื่อให้ระบบคำนวณรอบทบทวนให้อัตโนมัติ
              </p>
              <button
                onClick={() => onNavigate('curriculum')}
                className="min-h-[34px] rounded-lg border border-hairline bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent"
              >
                เลือกวิชาจากหลักสูตร
              </button>
            </div>
          ) : (
            <div className="divide-y divide-hairline rounded-lg border border-hairline bg-paper">
              {fadingSections.map(({ progress, retention }) => {
                const band = getRetentionBand(retention);
                return (
                  <button
                    key={progress.sectionId}
                    onClick={() => onOpenSection(progress.sectionId)}
                    className="flex min-h-[44px] w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition hover:bg-surface"
                  >
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-ink">
                        {formatSectionRef(progress.sectionId)}
                      </span>
                      <span className="ml-2 text-[11px] text-ink-muted">
                        {band.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="h-1.5 w-14 overflow-hidden rounded-full bg-subtle">
                        <div
                          className={`h-full ${
                            band.tone === 'strong' ? 'bg-success' : 'bg-accent'
                          }`}
                          style={{ width: `${retention}%` }}
                        />
                      </div>
                      <span className="tabular-nums w-9 text-right text-xs font-semibold text-ink">
                        {retention}%
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Right: Upcoming Exam Countdown (Offline IndexedDB) */}
        <section className="rounded-xl border border-hairline bg-surface p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-ink">ตารางสอบที่กำลังจะมาถึง</h2>
              <p className="text-[11px] text-ink-muted">
                บันทึกวันสอบเพื่อคำนวณวันนับถอยหลังและระดับความพร้อม
              </p>
            </div>
            <button
              onClick={() => setShowAddExam((s) => !s)}
              className="min-h-[32px] inline-flex items-center gap-1 rounded-md border border-hairline bg-paper px-2.5 py-1 text-[11px] font-semibold text-ink hover:border-accent"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              {showAddExam ? 'ปิดฟอร์ม' : 'เพิ่มวันสอบ'}
            </button>
          </div>

          {showAddExam && (
            <form
              onSubmit={handleAddExam}
              className="space-y-2.5 rounded-lg border border-hairline bg-paper p-3"
            >
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-ink-secondary">รายวิชา</span>
                  <select
                    value={newCourseCode}
                    onChange={(e) => setNewCourseCode(e.target.value)}
                    className="min-h-[36px] w-full rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-xs text-ink"
                  >
                    {courses.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code} · {c.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-ink-secondary">วันสอบ</span>
                  <input
                    type="date"
                    required
                    value={newExamDate}
                    onChange={(e) => setNewExamDate(e.target.value)}
                    className="min-h-[36px] w-full rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-xs text-ink"
                  />
                </label>
              </div>
              <input
                type="text"
                value={newExamNote}
                onChange={(e) => setNewExamNote(e.target.value)}
                placeholder="หมายเหตุ เช่น คาบเช้า ตึก KLB ห้อง 301 (ไม่บังคับ)"
                className="min-h-[36px] w-full rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-xs text-ink"
              />
              <button
                type="submit"
                className="min-h-[36px] w-full rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-on-accent"
              >
                บันทึกกำหนดสอบลงเครื่อง
              </button>
            </form>
          )}

          {exams.length === 0 ? (
            <div className="rounded-lg border border-dashed border-hairline bg-paper p-4 text-center space-y-1.5">
              <CalendarClock className="mx-auto h-5 w-5 text-ink-muted" strokeWidth={1.5} />
              <p className="text-xs text-ink-secondary">
                ยังไม่มีกำหนดสอบที่บันทึกไว้ กด “เพิ่มวันสอบ” เพื่อติดตามความพร้อมรายวิชา
              </p>
            </div>
          ) : (
            <div className="divide-y divide-hairline rounded-lg border border-hairline bg-paper">
              {exams.map((ex) => {
                const daysLeft = daysUntilDate(ex.examDate);
                const course = courses.find((c) => c.code === ex.courseCode);
                const hotTotal = course?.hotSections.length ?? 0;
                const hotDone = course
                  ? course.hotSections.filter((id) => masteredIds.has(id)).length
                  : 0;
                const readyPct = hotTotal > 0 ? Math.round((hotDone / hotTotal) * 100) : 0;

                return (
                  <div
                    key={ex.id}
                    className="flex items-center justify-between gap-3 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-accent">{ex.courseCode}</span>
                        <span className="truncate text-xs font-semibold text-ink">{ex.title}</span>
                      </div>
                      <div className="tabular-nums mt-0.5 text-[11px] text-ink-muted">
                        {ex.examDate}
                        {hotTotal > 0 && ` · ความพร้อม ${hotDone}/${hotTotal} มาตรา (${readyPct}%)`}
                        {ex.note && ` · ${ex.note}`}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`tabular-nums rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                          daysLeft < 0
                            ? 'bg-subtle text-ink-muted'
                            : daysLeft <= 7
                              ? 'bg-accent-subtle text-accent'
                              : 'bg-surface border border-hairline text-ink'
                        }`}
                      >
                        {daysLeft < 0 ? 'ผ่านแล้ว' : daysLeft === 0 ? 'วันนี้' : `อีก ${daysLeft} วัน`}
                      </span>
                      <button
                        onClick={() => handleDeleteExam(ex.id)}
                        aria-label={`ลบกำหนดสอบ ${ex.courseCode}`}
                        className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-md text-ink-muted hover:text-accent"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Zone 4.5: ผลปรนัย (MCQ Analytics) + กำหนดส่งคดีจากพื้นที่ทำงาน */}
      {(mcqStats && mcqStats.total > 0) || caseDeadlines.length > 0 ? (
        <section
          aria-labelledby="dashboard-mcq-workspace"
          className="rounded-xl border border-hairline bg-surface p-4 space-y-3"
        >
          <h2 id="dashboard-mcq-workspace" className="text-sm font-bold text-ink">
            ความคืบหน้าข้อสอบปรนัยและกำหนดส่งคดี
          </h2>

          {mcqStats && mcqStats.total > 0 && (
            <div>
              <p className="tabular-nums text-xs text-ink-secondary">
                ทำปรนัยแล้ว <strong className="text-ink">{mcqStats.total}</strong> ข้อ · ถูก{' '}
                <strong className="text-ink">{mcqStats.correctCount}</strong> ข้อ (
                {mcqStats.accuracy !== null ? `${Math.round(mcqStats.accuracy * 100)}%` : '-'})
              </p>
              {mcqStats.weakSections.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {mcqStats.weakSections.slice(0, 6).map((w) => (
                    <button
                      key={w.sectionId}
                      type="button"
                      onClick={() => onOpenSection(w.sectionId)}
                      className="min-h-[32px] rounded-md border border-hairline bg-paper px-2.5 py-1 text-xs font-medium text-ink-secondary hover:border-accent hover:text-accent"
                    >
                      {formatSectionRef(w.sectionId)} · ผิด {w.wrong}/{w.total}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {caseDeadlines.length > 0 && (
            <ul className="divide-y divide-hairline rounded-lg border border-hairline bg-paper">
              {caseDeadlines.map((c) => {
                const left = daysUntil(c.deadlineAt, Date.now());
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate('workspace')}
                      className="flex min-h-[40px] w-full items-center justify-between gap-3 px-3.5 py-2 text-left"
                    >
                      <span className="min-w-0 truncate text-xs font-medium text-ink">{c.title}</span>
                      <span className="tabular-nums shrink-0 text-[11px] text-ink-muted">
                        {formatDate(c.deadlineAt)} ·{' '}
                        {left < 0 ? `เลยกำหนด ${-left} วัน` : left === 0 ? 'วันนี้' : `อีก ${left} วัน`}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ) : null}

      {/* Zone 5: Module Shortcuts (All 5 Modules reachable cleanly on mobile & desktop) */}
      <section aria-labelledby="dashboard-shortcuts">
        <h2 id="dashboard-shortcuts" className="text-sm font-semibold text-ink">
          โมดูลการเรียนรู้ทั้งหมด
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shortcuts.map((sc) => {
            const Icon = sc.icon;
            return (
              <button
                key={sc.route}
                onClick={() => onNavigate(sc.route)}
                className="flex items-start gap-3 rounded-xl border border-hairline bg-surface p-4 text-left transition hover:border-accent/40"
              >
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-accent" strokeWidth={1.75} />
                <span>
                  <span className="block text-sm font-semibold text-ink">{sc.title}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-ink-secondary">
                    {sc.desc}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
