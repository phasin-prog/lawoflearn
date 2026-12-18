import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import type { Catalog, RUCourse } from './types';
import { loadCatalog } from './lib/dataLoader';
import { db } from './lib/db';
import { customCourseToRuCourse } from './lib/customCourses';
import { AppShell } from './app/AppShell';
import { readSectionParam, useHashRoute, writeSectionParam } from './app/useHashRoute';
import { SectionDetailSheet } from './components/SectionDetailSheet';
import { QuickJumpModal } from './components/QuickJumpModal';

// แยกแต่ละหน้าเป็น chunk ของตัวเอง: หน้าแรกโหลดเฉพาะโค้ดที่จำเป็น หน้าใดเปิดจึงดึงเฉพาะส่วนนั้น
// (ไฟล์ chunk ถูก precache โดย service worker จึงเปิดออฟไลน์ได้หลังโหลดครั้งแรก)
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const CurriculumPage = lazy(() =>
  import('./pages/CurriculumPage').then((m) => ({ default: m.CurriculumPage }))
);
const StudyPlannerPage = lazy(() =>
  import('./pages/StudyPlannerPage').then((m) => ({ default: m.StudyPlannerPage }))
);
const KnowledgePage = lazy(() =>
  import('./pages/KnowledgePage').then((m) => ({ default: m.KnowledgePage }))
);
const ExamPrepPage = lazy(() =>
  import('./pages/ExamPrepPage').then((m) => ({ default: m.ExamPrepPage }))
);
const ReasoningPage = lazy(() =>
  import('./pages/ReasoningPage').then((m) => ({ default: m.ReasoningPage }))
);
const WorkspacePage = lazy(() =>
  import('./pages/WorkspacePage').then((m) => ({ default: m.WorkspacePage }))
);
const ResourcesPage = lazy(() =>
  import('./pages/ResourcesPage').then((m) => ({ default: m.ResourcesPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

/** อัปเดต meta theme-color ให้ตรงกับธีมปัจจุบัน (ใช้สีเดียวกับ --paper) */
function applyThemeColor(isDark: boolean) {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', isDark ? '#111113' : '#FAF9F5');
}

/**
 * Law for Learn · รูทของแอป (Vite SPA, Offline-First / Zero-API ตาม PRODUCT.md)
 */
export function App() {
  const [route, navigate] = useHashRoute();
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(() => readSectionParam());
  const [practiceSectionId, setPracticeSectionId] = useState<string | null>(null);
  const [initialExamMode, setInitialExamMode] = useState<'generator' | 'cloze' | 'weak' | null>(null);
  const [quickJumpOpen, setQuickJumpOpen] = useState<boolean>(false);
  const [caseCourseFilter, setCaseCourseFilter] = useState<string>('ALL');
  const [masteredIds, setMasteredIds] = useState<Set<string>>(new Set());
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [fontSize, setFontSize] = useState<number>(17);
  const [customRuCourses, setCustomRuCourses] = useState<RUCourse[]>([]);

  async function loadCustomCourses() {
    const list = await db.customCourses.toArray();
    setCustomRuCourses(list.map(customCourseToRuCourse));
  }

  async function refreshMastery() {
    const all = await db.studyProgress.where('mastery').aboveOrEqual(1).toArray();
    setMasteredIds(new Set(all.map((a) => a.sectionId)));
  }

  useEffect(() => {
    loadCatalog()
      .then(setCatalog)
      .catch((err) => setError(err instanceof Error ? err.message : 'โหลดข้อมูลไม่สำเร็จ'));
    refreshMastery();
    loadCustomCourses().catch(console.error);
    db.settings.get('darkMode').then((s) => {
      const isDark = s?.value === 'true';
      setDarkMode(isDark);
      document.documentElement.classList.toggle('dark', isDark);
      applyThemeColor(isDark);
    });
    db.settings.get('fontSize').then((s) => {
      if (s?.value) {
        const size = Number(s.value);
        setFontSize(size);
        document.documentElement.style.setProperty('--law-font-size', `${size}px`);
      }
    });

    // หลังกู้คืนข้อมูลสำรอง ให้โหลด state ทั้งหมดใหม่โดยไม่ต้องรีเฟรชหน้า
    function onBackupImported() {
      refreshMastery().catch(console.error);
      loadCustomCourses().catch(console.error);
      db.settings.get('darkMode').then((s) => {
        const isDark = s?.value === 'true';
        setDarkMode(isDark);
        document.documentElement.classList.toggle('dark', isDark);
        applyThemeColor(isDark);
      });
      db.settings.get('fontSize').then((s) => {
        if (s?.value) {
          const size = Number(s.value);
          setFontSize(size);
          document.documentElement.style.setProperty('--law-font-size', `${size}px`);
        }
      });
    }
    window.addEventListener('ru-law-backup-imported', onBackupImported);
    return () => window.removeEventListener('ru-law-backup-imported', onBackupImported);
  }, []);

  const openSection = useCallback((sectionId: string | null) => {
    setActiveSectionId(sectionId);
    writeSectionParam(sectionId);
  }, []);

  // Deep link: เปิด/ปิดมาตราตาม hash เมื่อผู้ใช้กด back/forward หรือแก้ URL
  useEffect(() => {
    function onHashChange() {
      const sec = readSectionParam();
      if (sec) setActiveSectionId(sec);
      else setActiveSectionId(null);
    }
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Global Ctrl+K / Cmd+K Quick Jump (Jakob's Law + Fitts's Law)
  useEffect(() => {
    function handleGlobalKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickJumpOpen((open) => !open);
      }
    }
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  async function toggleDark() {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle('dark', next);
    applyThemeColor(next);
    await db.settings.put({ key: 'darkMode', value: String(next) });
  }

  async function changeFontSize(size: number) {
    setFontSize(size);
    document.documentElement.style.setProperty('--law-font-size', `${size}px`);
    await db.settings.put({ key: 'fontSize', value: String(size) });
  }

  function handleFilterCasesByCourse(courseCode: string) {
    setCaseCourseFilter(courseCode);
    navigate('resources');
  }

  function handlePracticeSection(sectionId: string) {
    setPracticeSectionId(sectionId);
    setInitialExamMode(null);
    navigate('exam');
  }

  function handleStartExamMode(mode: 'generator' | 'cloze' | 'weak') {
    setPracticeSectionId(null);
    setInitialExamMode(mode);
    navigate('exam');
  }

  const statsLine = catalog
    ? `${catalog.stats.totalSections.toLocaleString()} มาตรา · ${catalog.stats.curatedCases} คดี`
    : 'ออฟไลน์';

  // รายวิชาทั้งระบบ = แคตตาล็อกหลัก + รายวิชาเฉพาะของผู้ใช้ (ตัดรหัสที่ซ้ำกับแคตตาล็อก)
  const mergedCourses: RUCourse[] = catalog
    ? [
        ...catalog.courses,
        ...customRuCourses.filter((c) => !catalog.courses.some((cc) => cc.code === c.code))
      ]
    : [];

  return (
    <AppShell
      route={route}
      onNavigate={navigate}
      onOpenQuickJump={() => setQuickJumpOpen(true)}
      statsLine={statsLine}
      sheet={
        <>
          <SectionDetailSheet
            sectionId={activeSectionId}
            fontSize={fontSize}
            onClose={() => openSection(null)}
            onNavigateSection={openSection}
            onMasteryChange={refreshMastery}
            onPracticeSection={(id) => {
              openSection(null);
              handlePracticeSection(id);
            }}
          />
          <QuickJumpModal
            open={quickJumpOpen}
            onClose={() => setQuickJumpOpen(false)}
            onNavigate={navigate}
            onOpenSection={(id) => openSection(id)}
          />
        </>
      }
    >
      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-accent/30 bg-surface p-4 text-xs text-accent"
        >
          {error}
        </div>
      ) : !catalog ? (
        <div className="py-20 text-center text-xs text-ink-muted">กำลังโหลดฐานข้อมูล...</div>
      ) : (
        <Suspense
          fallback={
            <div className="py-20 text-center text-xs text-ink-muted">กำลังโหลดหน้า...</div>
          }
        >
          {route === 'dashboard' && (
            <DashboardPage
              courses={mergedCourses}
              totalSections={catalog.stats.totalSections}
              curatedCases={catalog.stats.curatedCases}
              masteredIds={masteredIds}
              onNavigate={navigate}
              onOpenSection={openSection}
              onStartExamMode={handleStartExamMode}
            />
          )}
          {route === 'curriculum' && (
            <CurriculumPage
              courses={mergedCourses}
              catalogCodes={catalog.courses.map((c) => c.code)}
              barBranches={catalog.barBranches || []}
              masteredIds={masteredIds}
              onOpenSection={openSection}
              onFilterCasesByCourse={handleFilterCasesByCourse}
              onCoursesChanged={() => void loadCustomCourses()}
            />
          )}
          {route === 'planner' && (
            <StudyPlannerPage courses={mergedCourses} onNavigate={navigate} />
          )}
          {route === 'knowledge' && (
            <KnowledgePage
              codes={catalog.codes}
              shardManifest={catalog.shardManifest}
              onOpenSection={openSection}
              onPracticeSection={handlePracticeSection}
            />
          )}
          {route === 'exam' && (
            <ExamPrepPage
              courses={catalog.courses}
              codes={catalog.codes}
              shardManifest={catalog.shardManifest}
              initialSectionId={practiceSectionId}
              initialMode={initialExamMode}
              onClearInitialSection={() => setPracticeSectionId(null)}
              onClearInitialMode={() => setInitialExamMode(null)}
              onMasteryChange={refreshMastery}
              onOpenSection={openSection}
            />
          )}
          {route === 'reasoning' && <ReasoningPage onOpenSection={openSection} />}
          {route === 'workspace' && <WorkspacePage onOpenSection={openSection} />}
          {route === 'resources' && (
            <ResourcesPage
              initialCourseFilter={caseCourseFilter}
              onOpenSection={openSection}
            />
          )}
          {route === 'settings' && (
            <SettingsPage
              catalog={catalog}
              darkMode={darkMode}
              onToggleDark={toggleDark}
              fontSize={fontSize}
              onChangeFontSize={changeFontSize}
              onOpenSection={openSection}
            />
          )}
        </Suspense>
      )}
    </AppShell>
  );
}

export default App;
