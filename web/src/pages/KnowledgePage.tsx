import type { CodeMeta } from '../types';
import { LawBrowser } from '../components/LawBrowser';

interface KnowledgePageProps {
  codes: CodeMeta[];
  shardManifest: Record<string, string[]>;
  onOpenSection: (sectionId: string) => void;
  onPracticeSection: (sectionId: string) => void;
}

/** Legal Knowledge > ประมวลกฎหมาย · ใช้ LawBrowser เดิม (tree/families/deka/list) */
export function KnowledgePage(props: KnowledgePageProps) {
  return (
    <div>
      <h1 className="sr-only">ประมวลกฎหมาย</h1>
      <LawBrowser {...props} />
    </div>
  );
}
