import { useState } from 'react';
import type { CodeMeta, RUCourse } from '../types';
import { ExamPractice } from '../components/ExamPractice';
import { QuizPractice } from '../components/QuizPractice';
import { handleTabListKeyDown } from '../lib/a11y';

interface ExamPrepPageProps {
  courses: RUCourse[];
  codes: CodeMeta[];
  shardManifest: Record<string, string[]>;
  initialSectionId: string | null;
  initialMode?: 'generator' | 'cloze' | 'weak' | null;
  onClearInitialSection: () => void;
  onClearInitialMode?: () => void;
  onMasteryChange: () => void;
  onOpenSection: (sectionId: string) => void;
}

/**
 * Exam Preparation (PRD §4.5): แยกสองรูปแบบชัดเจน
 * - อัตนัย / โจทย์ฎีกา + IRAC (ExamPractice เดิม รวม DekaQuestionGenerator และ WritingTutor)
 * - ปรนัย MCQ (QuizPractice · สร้างข้อสอบจากตัวบทในเครื่อง บันทึกผลลง IndexedDB)
 */
export function ExamPrepPage({ codes, shardManifest, onOpenSection, ...essayProps }: ExamPrepPageProps) {
  const [tab, setTab] = useState<'essay' | 'mcq'>('essay');

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold tracking-tight text-ink">ฝึกสอบ</h1>
      <div
        role="tablist"
        aria-label="รูปแบบข้อสอบ"
        onKeyDown={(e) => handleTabListKeyDown(e, ['essay', 'mcq'] as const, tab, setTab)}
        className="grid grid-cols-2 gap-1.5 rounded-lg bg-subtle p-1"
      >
        <button
          role="tab"
          aria-selected={tab === 'essay'}
          tabIndex={tab === 'essay' ? 0 : -1}
          onClick={() => setTab('essay')}
          className={`min-h-[36px] rounded-md py-2 text-xs font-semibold transition ${
            tab === 'essay' ? 'bg-surface text-ink' : 'text-ink-muted'
          }`}
        >
          อัตนัย / วินิจฉัย
        </button>
        <button
          role="tab"
          aria-selected={tab === 'mcq'}
          tabIndex={tab === 'mcq' ? 0 : -1}
          onClick={() => setTab('mcq')}
          className={`min-h-[36px] rounded-md py-2 text-xs font-semibold transition ${
            tab === 'mcq' ? 'bg-surface text-ink' : 'text-ink-muted'
          }`}
        >
          ปรนัย
        </button>
      </div>

      {tab === 'essay' ? (
        <ExamPractice {...essayProps} onOpenSection={onOpenSection} />
      ) : (
        <QuizPractice codes={codes} shardManifest={shardManifest} onOpenSection={onOpenSection} />
      )}
    </div>
  );
}
