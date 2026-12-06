import type { DekaEntry } from '../types';
import { formatSectionRef } from './lawLabels';
import { normalizeDigits } from './search';

export interface VerdictOption {
  id: string;
  label: string;
  isCorrect: boolean;
}

export interface GeneratedQuestion {
  id: string;
  deka: DekaEntry;
  courseCode: string;
  scenarioTitle: string;
  prompt: string;
  questionAsk: string;
  verdictOptions: VerdictOption[];
  visualChain: { stage: string; text: string }[];
  hints: {
    level1Course: string;
    level2Sections: string[];
    level3Checklist: string[];
  };
  modelAnswer: {
    sections: string[];
    dekaNo: string;
    relationType: string;
    holding: string;
    summaryTip: string;
  };
}

export interface RubricResult {
  totalScore: number;
  maxScore: 10;
  ruleScore: number;
  applyScore: number;
  verdictScore: number;
  missingSections: string[];
  verdictFeedback: string;
  aiGradingPrompt: string;
}

const PERSONA_SETS = [
  { p1: 'นายเอก', p2: 'นางสาวบี', p3: 'นายกล้า', org: 'บริษัท พ. จำกัด' },
  { p1: 'นายดำ', p2: 'นายแดง', p3: 'นายขาว', org: 'บริษัท ก. จำกัด' },
  { p1: 'นางสาวฟ้า', p2: 'นายดิน', p3: 'นางสายฝน', org: 'หจก. ส. การค้า' },
  { p1: 'นายธนา', p2: 'นางมาลี', p3: 'นายสมชาย', org: 'บริษัท ม. จำกัด' }
];

const COURSE_NAMES: Record<string, string> = {
  LAW1101: 'หลักกฎหมายมหาชน',
  LAW1102: 'หลักกฎหมายเอกชน (บุคคล)',
  LAW1103: 'นิติกรรมและสัญญา',
  LAW2101: 'ทรัพย์สิน',
  LAW2102: 'หนี้ และละเมิด',
  LAW2103: 'เอกเทศสัญญา',
  LAW2104: 'กฎหมายรัฐธรรมนูญ',
  LAW2105: 'ครอบครัวและมรดก',
  LAW2106: 'กฎหมายอาญา 1 (ภาคทั่วไป)',
  LAW3101: 'กฎหมายอาญา 2-3 (ภาคความผิด)',
  LAW3102: 'ห้างหุ้นส่วนและบริษัท',
  LAW3103: 'กฎหมายครอบครัว',
  LAW3104: 'วิธีพิจารณาความแพ่ง',
  LAW3105: 'วิธีพิจารณาความอาญา',
  LAW4104: 'กฎหมายแรงงาน'
};

function buildVerdictOptions(deka: DekaEntry): VerdictOption[] {
  const hay = `${deka.title} ${deka.holding} ${deka.sections.join(' ')}`;

  if (hay.includes('โมฆะ') && hay.includes('โมฆียะ')) {
    const voidWins = /เป็นโมฆะ|ตกเป็นโมฆะ/.test(deka.holding) && !/เพียงโมฆียะ/.test(deka.holding);
    return [
      { id: 'v1', label: 'นิติกรรมตกเป็นโมฆะ (เสียเปล่าตั้งแต่ต้น)', isCorrect: voidWins },
      { id: 'v2', label: 'นิติกรรมเป็นโมฆียะ (บอกล้าง / ให้สัตยาบันได้)', isCorrect: !voidWins },
      { id: 'v3', label: 'นิติกรรมสมบูรณ์ใช้บังคับได้ทันที', isCorrect: false }
    ];
  }

  if (deka.sections.includes('ccc-1382') && deka.sections.includes('ccc-1299')) {
    return [
      { id: 'v1', label: 'ยกสิทธิครอบครองปรปักษ์ขึ้นต่อสู้บุคคลภายนอกผู้สุจริตได้', isCorrect: false },
      { id: 'v2', label: 'ไม่อาจยกสิทธิครอบครองปรปักษ์ที่ยังไม่จดทะเบียนยันบุคคลภายนอกผู้สุจริตได้', isCorrect: true }
    ];
  }

  if (deka.sections.includes('pc-68') && deka.sections.includes('pc-69')) {
    const excess = /เกินสมควรแก่เหตุ/.test(deka.holding);
    return [
      { id: 'v1', label: 'ป้องกันโดยชอบด้วยกฎหมายพอสมควรแก่เหตุ (ไม่มีความผิด)', isCorrect: !excess },
      { id: 'v2', label: 'ป้องกันเกินสมควรแก่เหตุ (มีความผิดแต่ศาลลดโทษได้)', isCorrect: excess }
    ];
  }

  if (deka.sections.includes('pc-334') && deka.sections.includes('pc-352')) {
    const theft = /ลักทรัพย์/.test(deka.holding);
    return [
      { id: 'v1', label: 'ผิดฐานลักทรัพย์ (แย่งการครอบครอง)', isCorrect: theft },
      { id: 'v2', label: 'ผิดฐานยักยอก (ครอบครองอยู่แล้วเบียดบัง)', isCorrect: !theft }
    ];
  }

  if (deka.sections.includes('pc-341') && /ผิดสัญญาทางแพ่ง/.test(deka.holding)) {
    return [
      { id: 'v1', label: 'ผิดอาญาฐานฉ้อโกง (หลอกลวงตั้งแต่ต้น)', isCorrect: false },
      { id: 'v2', label: 'เป็นเพียงผิดสัญญาทางแพ่ง ไม่ผิดฉ้อโกง', isCorrect: true }
    ];
  }

  if (/คอมพิวเตอร์/.test(hay) && /หมิ่นประมาท/.test(hay)) {
    const isDefamation = /ไม่ผิด พ\.ร\.บ\.คอมพิวเตอร์|หมิ่นประมาท/.test(deka.holding);
    return [
      { id: 'v1', label: 'ผิด พ.ร.บ.คอมพิวเตอร์ ม.14(1)', isCorrect: !isDefamation },
      { id: 'v2', label: 'ผิดฐานหมิ่นประมาทตาม ป.อ. (ไม่เข้า พ.ร.บ.คอมพิวเตอร์ ม.14(1))', isCorrect: isDefamation }
    ];
  }

  const negativeOutcome = /ไม่ได้|ไม่ชอบ|ยกฟ้อง|ระงับ|โมฆะ|ฟังไม่ขึ้น|หลุดพ้น|ไม่เป็นความผิด/.test(deka.holding);
  return [
    { id: 'v1', label: 'ข้ออ้าง / คำฟ้องฟังขึ้น หรือมีผลสมบูรณ์ตามกฎหมาย', isCorrect: !negativeOutcome },
    { id: 'v2', label: 'ข้ออ้างฟังไม่ขึ้น / ไม่ชอบด้วยกฎหมาย หรือต้องห้ามตามหลักกฎหมาย', isCorrect: negativeOutcome }
  ];
}

function buildPromptByArea(deka: DekaEntry, persona: (typeof PERSONA_SETS)[number]): {
  prompt: string;
  questionAsk: string;
} {
  const course = deka.courses[0] || 'LAW1103';
  const issueText = deka.issue || deka.title;

  if (course === 'LAW2101') {
    return {
      prompt: `${persona.p1} และ ${persona.p2} มีข้อพิพาทเกี่ยวกับทรัพย์สินในประเด็นเรื่อง "${deka.title}" โดยมีข้อเท็จจริงสรุปได้ว่า: ${issueText} ต่อมา ${persona.p2} โต้แย้งสิทธิของ ${persona.p1} จนนำคดีขึ้นสู่ศาล`,
      questionAsk: `ให้ท่านวินิจฉัยว่า ข้ออ้างของ ${persona.p1} และ ${persona.p2} ฝ่ายใดฟังขึ้นตามกฎหมายทรัพย์สิน และศาลควรพิพากษาอย่างไร`
    };
  }

  if (course === 'LAW2102' || course === 'LAW2103' || course === 'LAW1103') {
    return {
      prompt: `${persona.p1} ได้ทำนิติกรรมหรือมีนิติสัมพันธ์กับ ${persona.p2} (เกี่ยวข้องกับ ${persona.org}) ในกรณี "${deka.title}" โดยมีข้อเท็จจริงว่า: ${issueText} ภายหลังเกิดการโต้แย้งเกี่ยวกับผลสมบูรณ์ของนิติกรรมหรือความรับผิดทางแพ่ง`,
      questionAsk: `ให้ท่านวินิจฉัยว่า นิติกรรมหรือข้อเรียกร้องระหว่าง ${persona.p1} กับ ${persona.p2} มีผลทางกฎหมายอย่างไร และคู่กรณีแต่ละฝ่ายมีสิทธิหรือความรับผิดเพียงใด`
    };
  }

  if (course === 'LAW2105') {
    return {
      prompt: `ในคดีครอบครัว/มรดก ระหว่าง ${persona.p1} กับ ${persona.p2} มีข้อพิพาทในประเด็น "${deka.title}" โดยข้อเท็จจริงปรากฏว่า: ${issueText}`,
      questionAsk: `ให้ท่านวินิจฉัยสิทธิและหน้าที่ของ ${persona.p1} และ ${persona.p2} ตามประมวลกฎหมายแพ่งและพาณิชย์ บรรพ 5 หรือ บรรพ 6`
    };
  }

  if (course === 'LAW2106' || course === 'LAW3101') {
    return {
      prompt: `ข้อเท็จจริงปรากฏว่า ${persona.p1} ได้กระทำการต่อ ${persona.p2} ในลักษณะที่เกี่ยวข้องกับ "${deka.title}" กล่าวคือ: ${issueText} พนักงานอัยการจึงฟ้อง ${persona.p1} เป็นจำเลยต่อศาล`,
      questionAsk: `ให้ท่านวินิจฉัยว่า การกระทำของ ${persona.p1} เป็นความผิดตามประมวลกฎหมายอาญาฐานใด หรือมีเหตุยกเว้น/ลดหย่อนโทษหรือไม่ เพียงใด`
    };
  }

  if (course === 'LAW3104' || course === 'LAW3105') {
    return {
      prompt: `ในชั้นพิจารณาคดีของศาล ระหว่าง ${persona.p1} (โจทก์) กับ ${persona.p2} (จำเลย) เกิดประเด็นปัญหาทางวิธีพิจารณาความเรื่อง "${deka.title}" โดยมีข้อเท็จจริงว่า: ${issueText}`,
      questionAsk: `ให้ท่านวินิจฉัยว่า คำฟ้อง คำร้อง หรือกระบวนพิจารณาดังกล่าวชอบด้วยกฎหมายวิธีพิจารณาความหรือไม่ และศาลควรสั่งอย่างไร`
    };
  }

  return {
    prompt: `${persona.p1} และ ${persona.p2} มีข้อพิพาทในประเด็น "${deka.title}" โดยมีข้อเท็จจริงว่า: ${issueText}`,
    questionAsk: `ให้ท่านวินิจฉัยผลทางกฎหมายของกรณีดังกล่าวพร้อมอ้างเหตุผลและมาตราที่เกี่ยวข้อง`
  };
}

export function generateQuestionFromDeka(deka: DekaEntry, variantSeed = 0): GeneratedQuestion {
  const persona = PERSONA_SETS[Math.abs(variantSeed) % PERSONA_SETS.length];
  const courseCode = deka.courses[0] || 'LAW1103';
  const courseName = COURSE_NAMES[courseCode] || 'กฎหมายแพ่งและพาณิชย์';
  const { prompt, questionAsk } = buildPromptByArea(deka, persona);

  const checklist = [
    `ระบุมาตราหลักที่เกี่ยวข้อง (${deka.sections.slice(0, 3).map(formatSectionRef).join(', ')}) พร้อมองค์ประกอบสำคัญ`,
    `ปรับข้อเท็จจริงเข้ากับแนวคำพิพากษาศาลฎีกา (${deka.relationType})`,
    deka.sections.length > 1
      ? 'วิเคราะห์ความเชื่อมโยงระหว่างมาตราหลักและมาตราพ่วงให้ครบถ้วน'
      : 'อธิบายเหตุผลและข้อยกเว้นของหลักกฎหมายให้ชัดเจน',
    'สรุปผลทางกฎหมายตอบคำถามโจทย์ให้ตรงประเด็น'
  ];

  return {
    id: `q-${deka.id}-${variantSeed}`,
    deka,
    courseCode,
    scenarioTitle: deka.title,
    prompt,
    questionAsk,
    verdictOptions: buildVerdictOptions(deka),
    visualChain: [
      {
        stage: '1. เหตุการณ์ / คู่กรณี',
        text: `${persona.p1} ↔ ${persona.p2} (${deka.title})`
      },
      {
        stage: '2. หลักและข้อยกเว้น',
        text: deka.sections.slice(0, 3).map(formatSectionRef).join(' + ')
      },
      {
        stage: '3. จุดชี้ขาดฎีกา',
        text: deka.holding.length > 90 ? `${deka.holding.slice(0, 90)}...` : deka.holding
      }
    ],
    hints: {
      level1Course: `${courseCode} — ${courseName} (แนว${deka.relationType})`,
      level2Sections: deka.sections,
      level3Checklist: checklist
    },
    modelAnswer: {
      sections: deka.sections,
      dekaNo: deka.dekaNo,
      relationType: deka.relationType,
      holding: deka.holding,
      summaryTip:
        deka.relationType === 'ข้อยกเว้น'
          ? 'ข้อนี้เป็นจุดหลอกยอดนิยมในข้อสอบ! ระวังข้อยกเว้นที่ทำให้ไม่เข้าหลักทั่วไป'
          : deka.relationType === 'ปรับบทคู่'
            ? 'ต้องปรับบทกฎหมายหลายมาตราคู่กัน หากอ้างมาตราเดียวคะแนนจะไม่ครบ'
            : 'วางหลักกฎหมายตามตัวบทให้แม่นแล้วปรับข้อเท็จจริงทีละองค์ประกอบ'
    }
  };
}

export function gradeWrittenAnswer(
  question: GeneratedQuestion,
  input: {
    rule: string;
    application: string;
    conclusion: string;
    selectedVerdictId: string | null;
  }
): RubricResult {
  const combined = normalizeDigits(`${input.rule} ${input.application} ${input.conclusion}`);
  const sections = question.modelAnswer.sections;

  const matchedSections: string[] = [];
  const missingSections: string[] = [];
  for (const secId of sections) {
    const secNum = secId.split('-')[1];
    if (combined.includes(secNum)) matchedSections.push(secId);
    else missingSections.push(secId);
  }

  // 1. Rule Score (max 3)
  const ruleRatio = sections.length > 0 ? matchedSections.length / sections.length : 1;
  const ruleScore = Math.round(ruleRatio * 3);

  // 2. Application Score (max 5)
  const candidateTerms = [
    'โมฆะ', 'โมฆียะ', 'เจตนา', 'ประมาท', 'สุจริต', 'ทุจริต', 'ครอบครอง',
    'เปิดเผย', 'สงบ', 'ค่าสินไหม', 'ผิดนัด', 'บอกเลิก', 'หลักฐานเป็นหนังสือ',
    'สินสมรส', 'ทายาท', 'ป้องกัน', 'พยายาม', 'ตัวการ', 'ลักทรัพย์', 'ยักยอก',
    'ฉ้อโกง', 'อำนาจฟ้อง', 'เคลือบคลุม', 'ฟ้องซ้ำ', 'อุทธรณ์', 'ล้มละลาย',
    'ศาลแขวง', 'องค์คณะ', 'ผู้เสียหายโดยนิตินัย', 'ค่าชดเชย'
  ];
  const targetKeywords = candidateTerms.filter((t) =>
    `${question.deka.title} ${question.deka.holding}`.includes(t)
  );
  const matchedKeywords = targetKeywords.filter((t) => combined.includes(t));
  const kwRatio = targetKeywords.length > 0 ? matchedKeywords.length / targetKeywords.length : 0.6;
  const depthBonus = input.application.trim().length >= 45 ? 2 : input.application.trim().length >= 15 ? 1 : 0;
  const applyScore = Math.min(5, Math.round(kwRatio * 3) + depthBonus);

  // 3. Verdict Score (max 2)
  const chosen = question.verdictOptions.find((v) => v.id === input.selectedVerdictId);
  const verdictScore = chosen?.isCorrect ? 2 : 0;
  const verdictFeedback = !chosen
    ? 'ยังไม่ได้เลือกคำฟันธงเบื้องต้น (0/2)'
    : chosen.isCorrect
      ? 'ฟันธงตรงตามแนวคำพิพากษาศาลฎีกา (+2)'
      : 'คำฟันธงคลาดเคลื่อนจากแนวคำพิพากษาศาลฎีกา (0/2) — ระวังการปรับบทกลับด้าน';

  const totalScore = Math.min(10, ruleScore + applyScore + verdictScore);

  const aiGradingPrompt = [
    'กรุณาทำหน้าที่เป็นอาจารย์ตรวจข้อสอบคณะนิติศาสตร์ มหาวิทยาลัยรามคำแหง / เนติบัณฑิต',
    `วิชา: ${question.courseCode}`,
    `โจทย์: ${question.prompt}`,
    `คำถาม: ${question.questionAsk}`,
    '',
    `ธงคำตอบอ้างอิง (ฎีกาที่ ${question.modelAnswer.dekaNo}):`,
    `- มาตราที่เกี่ยวข้อง: ${sections.map(formatSectionRef).join(', ')}`,
    `- แนววินิจฉัย: ${question.modelAnswer.holding}`,
    '',
    'คำตอบของผู้เรียน:',
    `1) วางหลักกฎหมาย: ${input.rule.trim() || '(ไม่ได้เขียน)'}`,
    `2) วินิจฉัย/ปรับบท: ${input.application.trim() || '(ไม่ได้เขียน)'}`,
    `3) สรุป: ${input.conclusion.trim() || '(ไม่ได้เขียน)'}`,
    chosen ? `- คำฟันธงที่เลือก: ${chosen.label}` : '',
    '',
    'กรุณาตรวจให้คะแนนเต็ม 10 คะแนน (แบ่งเป็น วางหลัก 3 / วินิจฉัยปรับบท 5 / สรุป 2):',
    '1. ชี้จุดที่ได้คะแนนและจุดที่ถูกหักคะแนนอย่างตรงไปตรงมา',
    '2. ระบุมาตราหรือองค์ประกอบที่ผู้เรียนตกหล่นหรือปรับบทคลาดเคลื่อน',
    '3. ช่วยเกลาสำนวนภาษากฎหมายให้สละสลวยแบบที่ใช้ตอบในห้องสอบจริง'
  ]
    .filter(Boolean)
    .join('\n');

  return {
    totalScore,
    maxScore: 10,
    ruleScore,
    applyScore,
    verdictScore,
    missingSections,
    verdictFeedback,
    aiGradingPrompt
  };
}

export const INTERLEAVE_PAIRS = [
  {
    id: 'theft-embezzle-fraud',
    label: 'คู่หลอกอาญา: ลักทรัพย์ ↔ ยักยอก ↔ ฉ้อโกง',
    poleA: /ลักทรัพย์|criminal-334|criminal-335/,
    poleB: /ยักยอก|ฉ้อโกง|criminal-352|criminal-341/
  },
  {
    id: 'void-voidable',
    label: 'คู่หลอกนิติกรรม: โมฆะ ↔ โมฆียะ',
    poleA: /โมฆะ|เจตนาลวง|นิติกรรมอำพราง|150|154|155/,
    poleB: /โมฆียะ|สำคัญผิด|ฉ้อฉล|156|157|159/
  },
  {
    id: 'defense-provocation',
    label: 'คู่หลอกเหตุยกเว้น/ลดโทษ: ป้องกัน ↔ บันดาลโทสะ',
    poleA: /ป้องกัน|เกินสมควรแก่เหตุ|criminal-68|criminal-69/,
    poleB: /บันดาลโทสะ|ประมาท|criminal-72|criminal-59/
  },
  {
    id: 'adverse-thirdparty',
    label: 'คู่หลอกทรัพย์สิน: ครอบครองปรปักษ์ ↔ บุคคลภายนอกสุจริต',
    poleA: /ครอบครองปรปักษ์|1382/,
    poleB: /บุคคลภายนอก|สุจริต|จดทะเบียน|1299|1300/
  },
  {
    id: 'cca-defamation',
    label: 'คู่หลอกดิจิทัล: พ.ร.บ.คอมพ์ฯ ↔ หมิ่นประมาท',
    poleA: /คอมพิวเตอร์|computer/,
    poleB: /หมิ่นประมาท|criminal-326|criminal-328/
  }
];

export function pickInterleavedDeka(
  dekas: DekaEntry[],
  seed: number,
  excludeId?: string
): { deka: DekaEntry; pairLabel: string } | null {
  for (let offset = 0; offset < INTERLEAVE_PAIRS.length; offset++) {
    const pair = INTERLEAVE_PAIRS[(Math.floor(seed / 2) + offset) % INTERLEAVE_PAIRS.length];
    const targetRegex = seed % 2 === 0 ? pair.poleA : pair.poleB;
    const fallbackRegex = seed % 2 === 0 ? pair.poleB : pair.poleA;

    const matchList = (rx: RegExp) =>
      dekas.filter((d) => {
        if (d.id === excludeId) return false;
        const hay = `${d.title} ${d.holding} ${d.sections.join(' ')}`;
        return rx.test(hay);
      });

    const primary = matchList(targetRegex);
    const pool = primary.length > 0 ? primary : matchList(fallbackRegex);
    if (pool.length > 0) {
      const picked = pool[seed % pool.length];
      return { deka: picked, pairLabel: pair.label };
    }
  }
  const fallback = pickRandomDeka(dekas, { course: 'ALL', source: 'ALL' }, excludeId);
  return fallback ? { deka: fallback, pairLabel: 'สลับข้ามหมวดกฎหมาย' } : null;
}

export function pickRandomDeka(
  dekas: DekaEntry[],
  filter: {
    course: string;
    lawCode?: string;
    source: 'ALL' | 'landmark' | 'archive' | 'weak';
    sectionId?: string;
    weakIds?: string[];
  },
  excludeId?: string
): DekaEntry | null {
  const pool = dekas.filter((d) => {
    if (filter.source === 'weak') {
      if (!filter.weakIds || !filter.weakIds.includes(d.id)) return false;
    }
    if (filter.sectionId && !d.sections.includes(filter.sectionId)) return false;
    if (filter.lawCode && filter.lawCode !== 'ALL') {
      if (!d.sections.some((s) => s.startsWith(`${filter.lawCode}-`))) return false;
    }
    if (filter.course !== 'ALL' && !d.courses.includes(filter.course)) return false;
    if (filter.source === 'landmark' && d.source === 'archive') return false;
    if (filter.source === 'archive' && d.source === 'landmark') return false;
    return true;
  });

  if (pool.length === 0) return null;
  const candidates = pool.length > 1 && excludeId ? pool.filter((d) => d.id !== excludeId) : pool;
  const idx = Math.floor(Math.random() * candidates.length);
  return candidates[idx] || pool[0];
}
