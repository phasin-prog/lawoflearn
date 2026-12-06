export interface CodeMeta {
  code: string;
  shortName: string;
  name: string;
  english: string;
  totalSections: number;
  errorCount: number;
}

export interface RUCourse {
  code: string;
  year: number;
  semester: number;
  credits: number;
  title: string;
  subtitle: string;
  description: string;
  primaryCode: string;
  hotSections: string[];
  keywords: string[];
  linkedCasesCount: number;
  linkedSectionsCount: number;
}

export interface BarBranch {
  code: string;
  title: string;
  subtitle: string;
  description: string;
  codes: string[];
  courses: string[];
  hotSections: string[];
  linkedCasesCount: number;
  linkedSectionsCount: number;
}

export interface Catalog {
  generatedAt: string;
  codes: CodeMeta[];
  shardManifest: Record<string, string[]>;
  courses: RUCourse[];
  barBranches?: BarBranch[];
  stats: {
    totalSections: number;
    totalArchiveFiles: number;
    extractedCases: number;
    curatedCases: number;
    linkedSectionsCount: number;
  };
}

export interface LawSection {
  id: string;
  code: string;
  section: string;
  sectionThai: string;
  text: string;
  hierarchy: string[];
  relatedSections: string[];
  ruCourses: string[];
  isRepealed: boolean;
  caseCount: number;
  shard: string;
}

export interface HierarchySectionItem {
  id: string;
  section: string;
  sectionThai: string;
  preview: string;
  shard: string;
}

export interface HierarchySubGroup {
  title: string;
  count: number;
  sections: HierarchySectionItem[];
}

export interface HierarchyBook {
  title: string;
  count: number;
  children: HierarchySubGroup[];
}

export interface LawHierarchy {
  code: string;
  shortName: string;
  name: string;
  tree: HierarchyBook[];
}

export interface CaseEntry {
  id: string;
  title: string;
  docType: string;
  category: string;
  courses: string[];
  sections: string[];
  excerpts: string[];
  summary: string;
  charCount: number;
}

export interface SectionCaseLink {
  id: string;
  title: string;
  docType: string;
  excerpt: string;
}

export interface LegalPhrase {
  phrase: string;
  category: string;
  course: string;
  meaning: string;
  usage: string;
}

export interface SearchDoc {
  id: string;
  code: string;
  sec: string;
  secTh: string;
  shard: string;
  snippet: string;
  courses: string[];
  caseCount: number;
}

export interface DekaEntry {
  id: string;
  dekaNo: string;
  dekaNoThai: string;
  title: string;
  issue: string;
  holding: string;
  relationType: 'วางหลัก' | 'ข้อยกเว้น' | 'ปรับบทคู่';
  level?: 'พื้นฐาน' | 'เนติบัณฑิต';
  sections: string[];
  courses: string[];
  source: 'archive' | 'landmark' | 'both';
  citationCount: number;
}

export interface SectionDekaCluster {
  dekaIds: string[];
  coSections: string[];
}

export interface EssayStepGuide {
  step: number;
  title: string;
  weight: string;
  goal: string;
  tips: string[];
  pitfalls: string[];
}

export interface WritingConnector {
  id: string;
  stage: 'rule' | 'fact' | 'apply' | 'rebut' | 'conclude';
  label: string;
  note: string;
}

export interface PolishDrill {
  id: string;
  course: string;
  plain: string;
  hint: string;
  model: string;
  sections: string[];
}

export interface LegalGlossaryTerm {
  id: string;
  term: string;
  plainThai: string;
  category: string;
  course: string;
  meaning: string;
  usageExample: string;
  relatedTerms: string[];
  relatedSections: string[];
  sourceRef?: string;
  archiveCount?: number;
}

export interface PleadingTemplate {
  id: string;
  title: string;
  examTarget: string;
  sections: string[];
  parts: string[];
}

export interface WritingKit {
  generatedAt: string;
  essaySteps: EssayStepGuide[];
  connectors: WritingConnector[];
  polishDrills: PolishDrill[];
  pleadingTemplates?: PleadingTemplate[];
  glossary: LegalGlossaryTerm[];
}

export interface FamilyNode {
  sectionId: string;
  label: string;
  note: string;
}

export interface FamilyBranch {
  groupName: string;
  relation: 'ลูกบท' | 'ผลทางกฎหมาย' | 'ข้อยกเว้น' | 'คู่เทียบ' | 'ข้ามประมวล';
  nodes: FamilyNode[];
}

export interface RUExamPattern {
  yearHint: string;
  question: string;
  keySections: string[];
  answerOutline: string;
}

export interface SectionFamily {
  id: string;
  title: string;
  branch: 'BAR1' | 'BAR2' | 'BAR3' | 'BAR4';
  courses: string[];
  summary: string;
  examTrap: string;
  root: {
    sectionId: string;
    role: string;
    label: string;
    note: string;
  };
  branches: FamilyBranch[];
  totalSections: number;
  linkedDekas: { id: string; dekaNo: string; title: string }[];
  linkedCasesCount: number;
  ruExamPatterns?: RUExamPattern[];
}

export interface SectionGuide {
  sectionId: string;
  elements: string[];
  legalEffect: string;
  principle: string;
  interpretation: {
    keyTerms: { term: string; meaning: string }[];
    scope: string;
    exceptions: string[];
  };
  isCurated?: boolean;
}
