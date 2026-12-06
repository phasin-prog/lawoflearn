import { useEffect, useState } from 'react';
import { BookOpen, Briefcase, GraduationCap, PenTool, Search } from 'lucide-react';
import type { Catalog } from './types';
import { loadCatalog } from './lib/dataLoader';
import { db } from './lib/db';
import { CourseRoadmap } from './components/CourseRoadmap';
import { LawBrowser } from './components/LawBrowser';
import { CaseLibrary } from './components/CaseLibrary';
import { ExamPractice } from './components/ExamPractice';
import { SearchAndSettings } from './components/SearchAndSettings';
import { SectionDetailSheet } from './components/SectionDetailSheet';

type TabKey = 'courses' | 'laws' | 'cases' | 'practice' | 'search';

export function App() {
  const [tab, setTab] = useState<TabKey>('courses');
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [practiceSectionId, setPracticeSectionId] = useState<string | null>(null);
  const [caseCourseFilter, setCaseCourseFilter] = useState<string>('ALL');
  const [masteredIds, setMasteredIds] = useState<Set<string>>(new Set());
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [fontSize, setFontSize] = useState<number>(17);

  async function refreshMastery() {
    const all = await db.studyProgress.where('mastery').aboveOrEqual(1).toArray();
    setMasteredIds(new Set(all.map((a) => a.sectionId)));
  }

  useEffect(() => {
    loadCatalog()
      .then(setCatalog)
      .catch((err) => setError(err instanceof Error ? err.message : 'โหลดข้อมูลไม่สำเร็จ'));
    refreshMastery();
    db.settings.get('darkMode').then((s) => {
      const isDark = s?.value === 'true';
      setDarkMode(isDark);
      document.documentElement.classList.toggle('dark', isDark);
    });
    db.settings.get('fontSize').then((s) => {
      if (s?.value) setFontSize(Number(s.value));
    });
  }, []);

  async function toggleDark() {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle('dark', next);
    await db.settings.put({ key: 'darkMode', value: String(next) });
  }

  async function changeFontSize(size: number) {
    setFontSize(size);
    await db.settings.put({ key: 'fontSize', value: String(size) });
  }

  function handleFilterCasesByCourse(courseCode: string) {
    setCaseCourseFilter(courseCode);
    setTab('cases');
  }

  function handlePracticeSection(sectionId: string) {
    setPracticeSectionId(sectionId);
    setTab('practice');
  }

  const navItems: { key: TabKey; label: string; icon: typeof GraduationCap }[] = [
    { key: 'courses', label: 'คอร์สติว', icon: GraduationCap },
    { key: 'laws', label: 'ประมวล', icon: BookOpen },
    { key: 'cases', label: 'คลังคดี', icon: Briefcase },
    { key: 'practice', label: 'ฝึกสอบ', icon: PenTool },
    { key: 'search', label: 'ค้นหา', icon: Search }
  ];

  return (
    <div className="min-h-screen bg-[#FAF9F5] dark:bg-[#111113] text-[#18181B] dark:text-[#F4F4F5] pb-24">
      {/* Minimal Editorial Header */}
      <header className="sticky top-0 z-30 border-b border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5]/95 dark:bg-[#111113]/95 backdrop-blur-sm">
        <div className="mx-auto max-w-2xl px-4 py-3 flex items-baseline justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <h1 className="text-base font-bold tracking-tight text-[#18181B] dark:text-[#F4F4F5]">
              นิติรามฯ
            </h1>
            <span className="text-xs font-medium text-[#8B1E24] dark:text-[#E06C75]">
              x งานคดี
            </span>
          </div>
          <span className="text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
            {catalog
              ? `${catalog.stats.totalSections.toLocaleString()} มาตรา · ${catalog.stats.curatedCases} คดี`
              : 'ออฟไลน์'}
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-2xl px-4 py-5">
        {error ? (
          <div className="rounded-xl border border-[#8B1E24]/30 bg-white dark:bg-[#18181B] p-4 text-xs text-[#8B1E24] dark:text-[#E06C75]">
            {error}
          </div>
        ) : !catalog ? (
          <div className="py-20 text-center text-xs text-[#71717A]">กำลังโหลดฐานข้อมูล...</div>
        ) : (
          <>
            {tab === 'courses' && (
              <CourseRoadmap
                courses={catalog.courses}
                masteredIds={masteredIds}
                onOpenSection={setActiveSectionId}
                onFilterCasesByCourse={handleFilterCasesByCourse}
              />
            )}
            {tab === 'laws' && (
              <LawBrowser
                codes={catalog.codes}
                shardManifest={catalog.shardManifest}
                onOpenSection={setActiveSectionId}
                onPracticeSection={handlePracticeSection}
              />
            )}
            {tab === 'cases' && (
              <CaseLibrary
                initialCourseFilter={caseCourseFilter}
                onOpenSection={setActiveSectionId}
              />
            )}
            {tab === 'practice' && (
              <ExamPractice
                courses={catalog.courses}
                initialSectionId={practiceSectionId}
                onClearInitialSection={() => setPracticeSectionId(null)}
                onMasteryChange={refreshMastery}
                onOpenSection={setActiveSectionId}
              />
            )}
            {tab === 'search' && (
              <SearchAndSettings
                darkMode={darkMode}
                onToggleDark={toggleDark}
                fontSize={fontSize}
                onChangeFontSize={changeFontSize}
                onOpenSection={setActiveSectionId}
              />
            )}
          </>
        )}
      </main>

      {/* Minimal Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-40 border-t border-[#E6E3DC] dark:border-[#2A2A2F] bg-[#FAF9F5]/95 dark:bg-[#111113]/95 backdrop-blur-sm pb-safe">
        <div className="mx-auto max-w-2xl grid grid-cols-5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                onClick={() => setTab(item.key)}
                className={`flex flex-col items-center justify-center py-2.5 gap-1 text-[11px] transition ${
                  active
                    ? 'font-semibold text-[#8B1E24] dark:text-[#E06C75]'
                    : 'font-medium text-[#71717A] dark:text-[#A1A1AA]'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2 : 1.5} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Section Detail Sheet */}
      <SectionDetailSheet
        sectionId={activeSectionId}
        fontSize={fontSize}
        onClose={() => setActiveSectionId(null)}
        onNavigateSection={(id) => setActiveSectionId(id)}
        onMasteryChange={refreshMastery}
      />
    </div>
  );
}

export default App;
