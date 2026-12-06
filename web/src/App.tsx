import { useEffect, useState } from 'react';
import { BookOpen, Briefcase, GraduationCap, Scale, Search, Sparkles } from 'lucide-react';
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
  const [fontSize, setFontSize] = useState<number>(16);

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
    { key: 'laws', label: 'ผังมาตรา', icon: BookOpen },
    { key: 'cases', label: 'คลังคดี', icon: Briefcase },
    { key: 'practice', label: 'ฝึกสอบ', icon: Sparkles },
    { key: 'search', label: 'ค้นหา', icon: Search }
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-24">
      {/* Top App Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md">
        <div className="mx-auto max-w-2xl px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-900 text-amber-300 flex items-center justify-center shadow-xs">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm font-bold leading-tight">นิติรามฯ x งานคดี</h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {catalog
                  ? `${catalog.stats.totalSections.toLocaleString()} มาตรา • ${catalog.stats.curatedCases} คดีตัวอย่าง`
                  : 'Zero-API Offline Study App'}
              </p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-100 dark:bg-emerald-900/40 px-2.5 py-1 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
            ออฟไลน์ 100%
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-2xl px-4 py-4">
        {error ? (
          <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-xs text-red-700">
            {error}
          </div>
        ) : !catalog ? (
          <div className="py-16 text-center text-sm text-slate-500">กำลังเตรียมฐานข้อมูลกฎหมาย...</div>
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

      {/* Bottom Mobile Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md pb-safe">
        <div className="mx-auto max-w-2xl grid grid-cols-5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                onClick={() => setTab(item.key)}
                className={`flex flex-col items-center justify-center py-2.5 gap-1 text-[11px] font-semibold transition ${
                  active
                    ? 'text-blue-800 dark:text-blue-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Section Detail Bottom Sheet / Modal */}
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
