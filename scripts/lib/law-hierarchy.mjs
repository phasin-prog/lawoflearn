export const CODE_META = {
  ccc: {
    code: 'ccc',
    shortName: 'ป.พ.พ.',
    name: 'ประมวลกฎหมายแพ่งและพาณิชย์',
    english: 'Civil and Commercial Code'
  },
  pc: {
    code: 'pc',
    shortName: 'ป.อ.',
    name: 'ประมวลกฎหมายอาญา',
    english: 'Criminal Code'
  },
  cpc: {
    code: 'cpc',
    shortName: 'ป.วิ.พ.',
    name: 'ประมวลกฎหมายวิธีพิจารณาความแพ่ง',
    english: 'Civil Procedure Code'
  },
  ccp: {
    code: 'ccp',
    shortName: 'ป.วิ.อ.',
    name: 'ประมวลกฎหมายวิธีพิจารณาความอาญา',
    english: 'Criminal Procedure Code'
  },
  con: {
    code: 'con',
    shortName: 'รธน.',
    name: 'รัฐธรรมนูญแห่งราชอาณาจักรไทย',
    english: 'Constitution'
  },
  ldc: {
    code: 'ldc',
    shortName: 'ป.ที่ดิน',
    name: 'ประมวลกฎหมายที่ดิน',
    english: 'Land Code'
  },
  rvc: {
    code: 'rvc',
    shortName: 'ป.รัษฎากร',
    name: 'ประมวลรัษฎากร',
    english: 'Revenue Code'
  }
};

export const RU_COURSES = [
  {
    code: 'LAW1101',
    year: 1,
    semester: 1,
    credits: 2,
    title: 'หลักกฎหมายมหาชน',
    subtitle: 'Principle of Public Law',
    description: 'แนวคิดพื้นฐานกฎหมายมหาชน รัฐ อำนาจอธิปไตย หลักนิติธรรม และความสัมพันธ์ระหว่างรัฐกับเอกชน',
    primaryCode: 'con',
    hotSections: ['con-1', 'con-3', 'con-4', 'con-5', 'con-25', 'con-26', 'con-27'],
    keywords: ['กฎหมายมหาชน', 'หลักนิติธรรม', 'รัฐธรรมนูญ', 'ปกครอง']
  },
  {
    code: 'LAW1102',
    year: 1,
    semester: 1,
    credits: 2,
    title: 'หลักกฎหมายเอกชน (บุคคล)',
    subtitle: 'Principle of Private Law',
    description: 'หลักกฎหมายเอกชน สภาพบุคคล ความสามารถ ผู้เยาว์ คนไร้ความสามารถ ภูมิลำเนา และนิติบุคคล',
    primaryCode: 'ccc',
    sectionRanges: [{ code: 'ccc', start: 1, end: 148 }],
    hotSections: ['ccc-4', 'ccc-5', 'ccc-15', 'ccc-19', 'ccc-21', 'ccc-28', 'ccc-32', 'ccc-37', 'ccc-61', 'ccc-66'],
    keywords: ['บุคคล', 'ผู้เยาว์', 'ความสามารถ', 'ภูมิลำเนา', 'นิติบุคคล']
  },
  {
    code: 'LAW1103',
    year: 1,
    semester: 2,
    credits: 3,
    title: 'นิติกรรมและสัญญา',
    subtitle: 'Juristic Acts and Contracts',
    description: 'หัวใจกฎหมายแพ่ง ปี 1: การแสดงเจตนา ซ่อนเร้น ลวง อำพราง สำคัญผิด กลฉ้อฉล ข่มขู่ โมฆะ โมฆียะ คำเสนอ-คำสนอง และอายุความ',
    primaryCode: 'ccc',
    sectionRanges: [
      { code: 'ccc', start: 149, end: 193 },
      { code: 'ccc', start: 354, end: 394 }
    ],
    hotSections: [
      'ccc-149', 'ccc-150', 'ccc-152', 'ccc-154', 'ccc-155', 'ccc-156', 'ccc-157',
      'ccc-159', 'ccc-164', 'ccc-172', 'ccc-176', 'ccc-181', 'ccc-193/30',
      'ccc-354', 'ccc-356', 'ccc-361', 'ccc-366', 'ccc-369', 'ccc-386', 'ccc-391'
    ],
    keywords: ['นิติกรรม', 'สัญญา', 'โมฆะ', 'โมฆียะ', 'แสดงเจตนา', 'อายุความ']
  },
  {
    code: 'LAW2101',
    year: 2,
    semester: 1,
    credits: 3,
    title: 'กฎหมายแพ่งและพาณิชย์ ว่าด้วยทรัพย์สิน',
    subtitle: 'Property Law',
    description: 'ประเภททรัพย์ ทรัพยสิทธิ การได้มาซึ่งอสังหาริมทรัพย์ กรรมสิทธิ์ ครอบครองปรปักษ์ และภาระจำยอม',
    primaryCode: 'ccc',
    sectionRanges: [{ code: 'ccc', start: 1298, end: 1434 }],
    hotSections: [
      'ccc-137', 'ccc-138', 'ccc-144', 'ccc-1298', 'ccc-1299', 'ccc-1300',
      'ccc-1303', 'ccc-1304', 'ccc-1308', 'ccc-1310', 'ccc-1312', 'ccc-1336',
      'ccc-1367', 'ccc-1377', 'ccc-1382', 'ccc-1387', 'ccc-1401'
    ],
    keywords: ['ครอบครองปรปักษ์', 'กรรมสิทธิ์', 'ภาระจำยอม', 'โฉนด', 'ทรัพยสิทธิ']
  },
  {
    code: 'LAW2102',
    year: 2,
    semester: 1,
    credits: 3,
    title: 'หนี้ และละเมิด',
    subtitle: 'Obligations & Torts',
    description: 'บ่อเกิดแห่งหนี้ ผิดนัดชำระหนี้ รับช่วงสิทธิ เพิกถอนการฉ้อฉล ละเมิด ความรับผิดเพื่อละเมิด และค่าสินไหมทดแทน',
    primaryCode: 'ccc',
    sectionRanges: [{ code: 'ccc', start: 194, end: 452 }],
    hotSections: [
      'ccc-194', 'ccc-203', 'ccc-204', 'ccc-213', 'ccc-215', 'ccc-222',
      'ccc-224', 'ccc-226', 'ccc-237', 'ccc-291', 'ccc-340', 'ccc-341',
      'ccc-420', 'ccc-425', 'ccc-429', 'ccc-437', 'ccc-438', 'ccc-448'
    ],
    keywords: ['ละเมิด', 'ผิดนัด', 'ค่าสินไหมทดแทน', 'เจ้าหนี้', 'ลูกหนี้']
  },
  {
    code: 'LAW2103',
    year: 2,
    semester: 2,
    credits: 3,
    title: 'เอกเทศสัญญา (ซื้อขาย เช่าทรัพย์ เช่าซื้อ กู้ยืม ค้ำประกัน)',
    subtitle: 'Specific Contracts',
    description: 'สัญญาที่ใช้บ่อยในชีวิตประจำวันและงานคดี: ซื้อขาย แลกเปลี่ยน ให้ เช่าทรัพย์ เช่าซื้อ กู้ยืมเงิน ค้ำประกัน จำนอง จำนำ',
    primaryCode: 'ccc',
    sectionRanges: [{ code: 'ccc', start: 453, end: 849 }],
    hotSections: [
      'ccc-453', 'ccc-456', 'ccc-458', 'ccc-460', 'ccc-472', 'ccc-491',
      'ccc-537', 'ccc-538', 'ccc-544', 'ccc-572', 'ccc-573', 'ccc-574',
      'ccc-653', 'ccc-654', 'ccc-680', 'ccc-681', 'ccc-691', 'ccc-702'
    ],
    keywords: ['เช่าซื้อ', 'ซื้อขาย', 'เช่าทรัพย์', 'กู้ยืม', 'ค้ำประกัน', 'จำนอง']
  },
  {
    code: 'LAW2105',
    year: 2,
    semester: 2,
    credits: 3,
    title: 'ครอบครัวและมรดก',
    subtitle: 'Family & Succession',
    description: 'การหมั้น การสมรส สินส่วนตัว-สินสมรส การหย่า อำนาจปกครองบุตร กองมรดก ทายาทโดยธรรม และพินัยกรรม',
    primaryCode: 'ccc',
    sectionRanges: [{ code: 'ccc', start: 1435, end: 1755 }],
    hotSections: [
      'ccc-1435', 'ccc-1457', 'ccc-1470', 'ccc-1471', 'ccc-1474', 'ccc-1476',
      'ccc-1516', 'ccc-1533', 'ccc-1599', 'ccc-1606', 'ccc-1629', 'ccc-1646', 'ccc-1656'
    ],
    keywords: ['หย่า', 'สินสมรส', 'มรดก', 'พินัยกรรม', 'ผู้จัดการมรดก']
  },
  {
    code: 'LAW2106',
    year: 2,
    semester: 1,
    credits: 3,
    title: 'กฎหมายอาญา 1 (ภาคบทบัญญัติทั่วไป)',
    subtitle: 'Criminal Law 1 (General Provisions)',
    description: 'โครงสร้างความรับผิดทางอาญา เจตนา ประมาท พลาด ป้องกัน จำเป็น พยายาม ตัวการ ผู้ใช้ ผู้สนับสนุน',
    primaryCode: 'pc',
    sectionRanges: [{ code: 'pc', start: 1, end: 106 }],
    hotSections: [
      'pc-2', 'pc-18', 'pc-59', 'pc-60', 'pc-62', 'pc-67', 'pc-68', 'pc-69',
      'pc-80', 'pc-81', 'pc-83', 'pc-84', 'pc-86', 'pc-90', 'pc-91'
    ],
    keywords: ['เจตนา', 'ประมาท', 'ป้องกัน', 'พยายาม', 'ตัวการ', 'ผู้สนับสนุน']
  },
  {
    code: 'LAW3101',
    year: 3,
    semester: 1,
    credits: 3,
    title: 'กฎหมายอาญา 2-3 (ภาคความผิด)',
    subtitle: 'Criminal Law (Offenses)',
    description: 'ความผิดต่อชีวิต ร่างกาย เสรีภาพ ชื่อเสียง เอกสาร และความผิดเกี่ยวกับทรัพย์ (ลักทรัพย์ วิ่งราว ชิง ปล้น ยักยอก ฉ้อโกง)',
    primaryCode: 'pc',
    sectionRanges: [{ code: 'pc', start: 107, end: 398 }],
    hotSections: [
      'pc-264', 'pc-265', 'pc-268', 'pc-288', 'pc-289', 'pc-290', 'pc-295', 'pc-297',
      'pc-326', 'pc-334', 'pc-335', 'pc-336', 'pc-339', 'pc-340', 'pc-341', 'pc-352', 'pc-358', 'pc-362'
    ],
    keywords: ['ลักทรัพย์', 'ยักยอก', 'ฉ้อโกง', 'ปลอมเอกสาร', 'ทำร้ายร่างกาย', 'หมิ่นประมาท']
  },
  {
    code: 'LAW3104',
    year: 3,
    semester: 1,
    credits: 3,
    title: 'วิธีพิจารณาความแพ่ง',
    subtitle: 'Civil Procedure Law',
    description: 'อำนาจฟ้อง เขตอำนาจศาล คำฟ้อง คำให้การ การขาดนัด อุทธรณ์ ฎีกา และทุเลาการบังคับคดี',
    primaryCode: 'cpc',
    sectionRanges: [{ code: 'cpc', start: 1, end: 325 }],
    hotSections: [
      'cpc-1', 'cpc-4', 'cpc-18', 'cpc-23', 'cpc-55', 'cpc-142', 'cpc-144', 'cpc-148',
      'cpc-172', 'cpc-177', 'cpc-179', 'cpc-197', 'cpc-223', 'cpc-224', 'cpc-247'
    ],
    keywords: ['คำฟ้อง', 'คำให้การ', 'อุทธรณ์', 'ฎีกา', 'ทุเลาการบังคับคดี']
  },
  {
    code: 'LAW3105',
    year: 3,
    semester: 2,
    credits: 3,
    title: 'วิธีพิจารณาความอาญา',
    subtitle: 'Criminal Procedure Law',
    description: 'อำนาจสอบสวน การจับ ค้น ปล่อยชั่วคราว คำฟ้องอาญา ไต่สวนมูลฟ้อง สืบพยาน และอุทธรณ์-ฎีกาคดีอาญา',
    primaryCode: 'ccp',
    sectionRanges: [{ code: 'ccp', start: 1, end: 267 }],
    hotSections: [
      'ccp-2', 'ccp-15', 'ccp-28', 'ccp-37', 'ccp-39', 'ccp-78', 'ccp-92', 'ccp-106',
      'ccp-158', 'ccp-161', 'ccp-162', 'ccp-173', 'ccp-192', 'ccp-193', 'ccp-226'
    ],
    keywords: ['ฟ้องอาญา', 'ไต่สวนมูลฟ้อง', 'หมายจับ', 'ประกันตัว', 'ตั้งทนายขอแรง']
  }
];

const FALLBACK_HIERARCHIES = {
  ccc: [
    { start: 1, end: 193, book: 'บรรพ 1 หลักทั่วไป' },
    { start: 194, end: 452, book: 'บรรพ 2 หนี้' },
    { start: 453, end: 1011, book: 'บรรพ 3 เอกเทศสัญญา (ซื้อขาย-ตัวแทน)' },
    { start: 1012, end: 1297, book: 'บรรพ 3 เอกเทศสัญญา (หุ้นส่วน-บริษัท)' },
    { start: 1298, end: 1434, book: 'บรรพ 4 ทรัพย์สิน' },
    { start: 1435, end: 1598, book: 'บรรพ 5 ครอบครัว' },
    { start: 1599, end: 1755, book: 'บรรพ 6 มรดก' }
  ],
  pc: [
    { start: 1, end: 106, book: 'ภาค 1 บทบัญญัติทั่วไป' },
    { start: 107, end: 366, book: 'ภาค 2 ความผิด' },
    { start: 367, end: 398, book: 'ภาค 3 ลหุโทษ' }
  ],
  cpc: [
    { start: 1, end: 169, book: 'ภาค 1 บททั่วไป' },
    { start: 170, end: 222, book: 'ภาค 2 วิธีพิจารณาสามัญในศาลชั้นต้น' },
    { start: 223, end: 252, book: 'ภาค 3 อุทธรณ์และฎีกา' },
    { start: 253, end: 367, book: 'ภาค 4 วิธีการชั่วคราวและการบังคับคดี' }
  ],
  ccp: [
    { start: 1, end: 51, book: 'ภาค 1 ข้อความเบื้องต้น' },
    { start: 52, end: 156, book: 'ภาค 2 สอบสวน' },
    { start: 157, end: 192, book: 'ภาค 3 วิธีพิจารณาในศาลชั้นต้น' },
    { start: 193, end: 225, book: 'ภาค 4 อุทธรณ์และฎีกา' },
    { start: 226, end: 267, book: 'ภาค 5 พยานหลักฐาน และภาค 6 บังคับคดี' }
  ]
};

export function getFallbackHierarchy(code, sectionNum) {
  const n = parseInt(sectionNum, 10);
  const ranges = FALLBACK_HIERARCHIES[code] || [];
  for (const r of ranges) {
    if (n >= r.start && n <= r.end) {
      return [r.book];
    }
  }
  return ['บทบัญญัติอื่น ๆ'];
}

export function getRUCoursesForSection(code, sectionNum) {
  const n = parseInt(sectionNum, 10);
  const matched = [];
  for (const c of RU_COURSES) {
    if (c.sectionRanges) {
      for (const r of c.sectionRanges) {
        if (r.code === code && n >= r.start && n <= r.end) {
          matched.push(c.code);
          break;
        }
      }
    }
  }
  return matched;
}
