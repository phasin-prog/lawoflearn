import { CaseLibrary } from '../components/CaseLibrary';
import { NewLaws } from '../components/NewLaws';

interface ResourcesPageProps {
  initialCourseFilter: string;
  onOpenSection: (sectionId: string) => void;
}

/** Resources: กฎหมายใหม่ พ.ศ. 2569 + คลังคดีและภาษากฎหมาย */
export function ResourcesPage(props: ResourcesPageProps) {
  return (
    <div className="space-y-8">
      <h1 className="sr-only">คลังคดีและภาษากฎหมาย</h1>
      <NewLaws />
      <CaseLibrary {...props} />
    </div>
  );
}
