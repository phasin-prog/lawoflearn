import type { BarBranch, RUCourse } from '../types';
import { CourseRoadmap } from '../components/CourseRoadmap';
import { CourseManager } from '../components/CourseManager';

interface CurriculumPageProps {
  /** รายวิชาที่ผสานแล้ว (แคตตาล็อกหลัก + รายวิชาเฉพาะของผู้ใช้) */
  courses: RUCourse[];
  catalogCodes: string[];
  barBranches: BarBranch[];
  masteredIds: Set<string>;
  onOpenSection: (sectionId: string) => void;
  onFilterCasesByCourse: (courseCode: string) => void;
  onCoursesChanged: () => void;
}

/** Academic > Curriculum: จัดการรายวิชาเฉพาะ (CRUD ในเครื่อง) + แผนที่หลักสูตร */
export function CurriculumPage({
  courses,
  catalogCodes,
  barBranches,
  masteredIds,
  onOpenSection,
  onFilterCasesByCourse,
  onCoursesChanged
}: CurriculumPageProps) {
  return (
    <div className="space-y-6">
      <h1 className="sr-only">หลักสูตรและรายวิชา</h1>
      <CourseManager catalogCodes={catalogCodes} onChanged={onCoursesChanged} />
      <CourseRoadmap
        courses={courses}
        barBranches={barBranches}
        masteredIds={masteredIds}
        onOpenSection={onOpenSection}
        onFilterCasesByCourse={onFilterCasesByCourse}
      />
    </div>
  );
}
