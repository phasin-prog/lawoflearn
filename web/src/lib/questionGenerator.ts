import type { DekaEntry } from '../types';

export interface GeneratedQuestion {
  id: string;
  deka: DekaEntry;
  courseCode: string;
  scenarioTitle: string;
  prompt: string;
  questionAsk: string;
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
  LAW2105: 'ครอบครัวและมรดก',
  LAW2106: 'กฎหมายอาญา 1 (ภาคทั่วไป)',
  LAW3101: 'กฎหมายอาญา 2-3 (ภาคความผิด)',
  LAW3104: 'วิธีพิจารณาความแพ่ง',
  LAW3105: 'วิธีพิจารณาความอาญา'
};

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
    `ระบุมาตราหลักที่เกี่ยวข้อง (${deka.sections.slice(0, 3).map((s) => s.replace('-', ' ม.')).join(', ')}) พร้อมองค์ประกอบสำคัญ`,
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

export function pickRandomDeka(
  dekas: DekaEntry[],
  filter: { course: string; source: 'ALL' | 'landmark' | 'archive'; sectionId?: string },
  excludeId?: string
): DekaEntry | null {
  const pool = dekas.filter((d) => {
    if (filter.sectionId && !d.sections.includes(filter.sectionId)) return false;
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
