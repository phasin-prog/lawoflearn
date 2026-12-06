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
  constitution: {
    code: 'constitution',
    shortName: 'รธน.',
    name: 'รัฐธรรมนูญแห่งราชอาณาจักรไทย พ.ศ. ๒๕๖๐',
    english: 'Constitution 2017'
  },
  court: {
    code: 'court',
    shortName: 'พระธรรมนูญศาลฯ',
    name: 'พระธรรมนูญศาลยุติธรรม',
    english: 'Law on Organization of Courts of Justice'
  },
  district: {
    code: 'district',
    shortName: 'พ.ร.บ.ศาลแขวงฯ',
    name: 'กฎหมายวิธีพิจารณาความอาญาในศาลแขวง',
    english: 'District Court Criminal Procedure Act'
  },
  bankruptcy: {
    code: 'bankruptcy',
    shortName: 'พ.ร.บ.ล้มละลาย',
    name: 'พระราชบัญญัติล้มละลาย',
    english: 'Bankruptcy Act'
  },
  labor: {
    code: 'labor',
    shortName: 'กฎหมายแรงงาน',
    name: 'กฎหมายคุ้มครองแรงงานและแรงงานสัมพันธ์',
    english: 'Labor Law'
  },
  consumer: {
    code: 'consumer',
    shortName: 'คุ้มครองผู้บริโภค',
    name: 'กฎหมายคุ้มครองผู้บริโภคและวิธีพิจารณาคดีผู้บริโภค',
    english: 'Consumer Protection Law'
  },
  computer: {
    code: 'computer',
    shortName: 'พ.ร.บ.คอมพิวเตอร์',
    name: 'พ.ร.บ.ว่าด้วยการกระทำความผิดเกี่ยวกับคอมพิวเตอร์',
    english: 'Computer Crime Act'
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
    description: 'แนวคิดพื้นฐานกฎหมายมหาชน รัฐ อำนาจอธิปไตย หลักนิติธรรม รัฐธรรมนูญ และความสัมพันธ์ระหว่างรัฐกับเอกชน',
    primaryCode: 'constitution',
    sectionRanges: [{ code: 'constitution', start: 1, end: 279 }],
    hotSections: ['constitution-1', 'constitution-3', 'constitution-4', 'constitution-5', 'constitution-25', 'constitution-26', 'constitution-27'],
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
    code: 'LAW2104',
    year: 2,
    semester: 2,
    credits: 3,
    title: 'กฎหมายรัฐธรรมนูญและสถาบันการเมือง',
    subtitle: 'Constitutional Law & Political Institutions',
    description: 'รูปแบบของรัฐ รัฐสภา คณะรัฐมนตรี ศาล องค์กรอิสระ และการตรวจสอบความชอบด้วยรัฐธรรมนูญ',
    primaryCode: 'constitution',
    sectionRanges: [{ code: 'constitution', start: 79, end: 255 }],
    hotSections: ['constitution-79', 'constitution-112', 'constitution-158', 'constitution-188', 'constitution-210', 'constitution-212'],
    keywords: ['รัฐธรรมนูญ', 'รัฐสภา', 'คณะรัฐมนตรี', 'ศาลรัฐธรรมนูญ']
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
    code: 'LAW3102',
    year: 3,
    semester: 1,
    credits: 3,
    title: 'ห้างหุ้นส่วน บริษัท และบริษัทมหาชนจำกัด',
    subtitle: 'Partnerships & Companies',
    description: 'ห้างหุ้นส่วนสามัญ ห้างหุ้นส่วนจำกัด บริษัทจำกัด การจัดตั้ง ทุน หุ้น กรรมการ มติที่ประชุม และความรับผิดของผู้เป็นหุ้นส่วน',
    primaryCode: 'ccc',
    sectionRanges: [{ code: 'ccc', start: 1012, end: 1297 }],
    hotSections: ['ccc-1012', 'ccc-1015', 'ccc-1025', 'ccc-1050', 'ccc-1077', 'ccc-1087', 'ccc-1096', 'ccc-1144', 'ccc-1169'],
    keywords: ['ห้างหุ้นส่วน', 'บริษัทจำกัด', 'หุ้นส่วนผู้จัดการ', 'กรรมการบริษัท']
  },
  {
    code: 'LAW3103',
    year: 3,
    semester: 2,
    credits: 2,
    title: 'กฎหมายแพ่งและพาณิชย์ ว่าด้วยครอบครัว',
    subtitle: 'Family Law',
    description: 'การหมั้น เงื่อนไขการสมรส ทรัพย์สินระหว่างสามีภริยา สินส่วนตัว-สินสมรส การหย่า และสิทธิหน้าที่บิดามารดากับบุตร',
    primaryCode: 'ccc',
    sectionRanges: [{ code: 'ccc', start: 1435, end: 1598 }],
    hotSections: ['ccc-1435', 'ccc-1448', 'ccc-1457', 'ccc-1471', 'ccc-1474', 'ccc-1476', 'ccc-1516', 'ccc-1533'],
    keywords: ['หมั้น', 'สมรส', 'สินสมรส', 'หย่า', 'รับรองบุตร']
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
    sectionRanges: [{ code: 'cpc', start: 1, end: 367 }],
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
  },
  {
    code: 'LAW4101',
    year: 4,
    semester: 1,
    credits: 2,
    title: 'กฎหมายเกี่ยวกับภาษีเงินได้',
    subtitle: 'Law on Income Tax',
    description: 'หลักทั่วไปภาษีอากร ภาษีเงินได้บุคคลธรรมดา เงินได้พึงประเมิน ค่าใช้จ่าย ค่าลดหย่อน และภาษีเงินได้นิติบุคคล',
    primaryCode: 'constitution',
    hotSections: ['constitution-50'],
    keywords: ['ภาษีเงินได้', 'ประมวลรัษฎากร', 'เงินได้พึงประเมิน']
  },
  {
    code: 'LAW4102',
    year: 4,
    semester: 1,
    credits: 2,
    title: 'การว่าความและการจัดทำเอกสารทางกฎหมาย',
    subtitle: 'Lawyer Practice & Legal Documents',
    description: 'เทคนิคการว่าความ การตรวจสำนวน ร่างคำฟ้องแพ่ง-อาญา คำให้การ คำร้อง คำแถลง สัญญา พินัยกรรม และหนังสือบอกกล่าวทวงถาม',
    primaryCode: 'cpc',
    hotSections: ['cpc-55', 'cpc-172', 'cpc-177', 'ccp-158', 'court-25'],
    keywords: ['คำฟ้อง', 'คำให้การ', 'คำร้อง', 'ทวงถาม', 'ว่าความ']
  },
  {
    code: 'LAW4103',
    year: 4,
    semester: 1,
    credits: 3,
    title: 'กฎหมายระหว่างประเทศแผนกคดีเมือง',
    subtitle: 'Public International Law',
    description: 'บ่อเกิดกฎหมายระหว่างประเทศ รัฐ องค์การระหว่างประเทศ สนธิสัญญา ดินแดน กฎหมายทะเล และการระงับข้อพิพาทระหว่างประเทศ',
    primaryCode: 'constitution',
    hotSections: ['constitution-178'],
    keywords: ['สนธิสัญญา', 'กฎหมายระหว่างประเทศ', 'รัฐ']
  },
  {
    code: 'LAW4104',
    year: 4,
    semester: 2,
    credits: 2,
    title: 'กฎหมายแรงงานและการประกันสังคม',
    subtitle: 'Labour & Social Security Law',
    description: 'สัญญาจ้างแรงงาน ค่าจ้าง วันหยุด การเลิกจ้าง ค่าชดเชย ข้อยกเว้นความผิดร้ายแรง แรงงานสัมพันธ์ และประกันสังคม',
    primaryCode: 'labor',
    sectionRanges: [{ code: 'labor', start: 1, end: 200 }],
    hotSections: ['labor-5', 'labor-17', 'labor-118', 'labor-119', 'labor-124'],
    keywords: ['แรงงาน', 'เลิกจ้าง', 'ค่าชดเชย', 'นายจ้าง', 'ลูกจ้าง']
  },
  {
    code: 'LAW4105',
    year: 4,
    semester: 2,
    credits: 2,
    title: 'หลักวิชาชีพและจรรยาบรรณของนักกฎหมาย',
    subtitle: 'Legal Profession & Ethics',
    description: 'มรรยาททนายความ จริยธรรมผู้พิพากษาและพนักงานอัยการ ความรับผิดชอบต่อลูกความ ศาล และสังคม',
    primaryCode: 'court',
    hotSections: ['court-25', 'court-26', 'cpc-18'],
    keywords: ['จรรยาบรรณ', 'มรรยาททนายความ', 'วิชาชีพกฎหมาย']
  },
  {
    code: 'LAW4106',
    year: 4,
    semester: 2,
    credits: 2,
    title: 'กฎหมายระหว่างประเทศแผนกคดีบุคคลและคดีอาญา',
    subtitle: 'Private & Criminal International Law',
    description: 'การขัดกันแห่งกฎหมาย สัญชาติ ภูมิลำเนา เขตอำนาจศาลคดีมีองค์ประกอบต่างด้าว และการส่งผู้ร้ายข้ามแดน',
    primaryCode: 'pc',
    hotSections: ['pc-4', 'pc-7', 'pc-8', 'pc-9'],
    keywords: ['ขัดกันแห่งกฎหมาย', 'สัญชาติ', 'ส่งผู้ร้ายข้ามแดน']
  }
];

export const BAR_EXAM_BRANCHES = [
  {
    code: 'BAR1',
    title: 'ขาแพ่ง (กฎหมายแพ่งและพาณิชย์)',
    subtitle: 'ทรัพย์ หนี้ ละเมิด นิติกรรม สัญญา ครอบครัว มรดก แรงงาน และผู้บริโภค',
    description: 'ครอบคลุม ป.พ.พ. ทั้ง 6 บรรพ ควบคู่กฎหมายคุ้มครองแรงงานและกฎหมายคุ้มครองผู้บริโภค โดยเน้นฎีกาปรับบทข้ามบรรพและข้อยกเว้นเรื่องบุคคลภายนอกผู้สุจริต',
    codes: ['ccc', 'labor', 'consumer'],
    courses: ['LAW1102', 'LAW1103', 'LAW2101', 'LAW2102', 'LAW2103', 'LAW2105'],
    hotSections: [
      'ccc-150', 'ccc-155', 'ccc-156', 'ccc-237', 'ccc-420', 'ccc-425', 'ccc-437',
      'ccc-456', 'ccc-574', 'ccc-653', 'ccc-686', 'ccc-1299', 'ccc-1300', 'ccc-1382',
      'ccc-1401', 'ccc-1516', 'ccc-1533', 'ccc-1629', 'labor-118', 'consumer-22'
    ]
  },
  {
    code: 'BAR2',
    title: 'ขาอาญา (กฎหมายอาญาและกฎหมายพิเศษ)',
    subtitle: 'ภาคทั่วไป ภาคความผิด และ พ.ร.บ.ว่าด้วยการกระทำความผิดเกี่ยวกับคอมพิวเตอร์',
    description: 'เจาะลึกโครงสร้างความรับผิด กรรมเดียวผิดกฎหมายหลายบท vs ต่างกรรมต่างวาระ ความผิดต่อชีวิตและทรัพย์ และความผิดทางคอมพิวเตอร์',
    codes: ['pc', 'computer'],
    courses: ['LAW2106', 'LAW3101'],
    hotSections: [
      'pc-59', 'pc-62', 'pc-68', 'pc-69', 'pc-80', 'pc-83', 'pc-84', 'pc-86',
      'pc-90', 'pc-91', 'pc-264', 'pc-268', 'pc-288', 'pc-290', 'pc-334', 'pc-335',
      'pc-339', 'pc-341', 'pc-352', 'computer-14'
    ]
  },
  {
    code: 'BAR3',
    title: 'ขาวิธีพิจารณาความแพ่ง (วิ.แพ่ง พระธรรมนูญศาล ล้มละลาย)',
    subtitle: 'ป.วิ.พ. พระธรรมนูญศาลยุติธรรม และ พ.ร.บ.ล้มละลาย',
    description: 'อำนาจศาลและองค์คณะผู้พิพากษาตามพระธรรมนูญศาลฯ เขตอำนาจศาล คำฟ้อง คำให้การ ขาดนัด ฟ้องซ้ำ-ฟ้องซ้อน อุทธรณ์ ฎีกา และหลักเกณฑ์ขอให้ล้มละลาย',
    codes: ['cpc', 'court', 'bankruptcy'],
    courses: ['LAW3104'],
    hotSections: [
      'cpc-4', 'cpc-18', 'cpc-55', 'cpc-142', 'cpc-144', 'cpc-148', 'cpc-172',
      'cpc-177', 'cpc-197', 'cpc-223', 'cpc-247', 'court-16', 'court-17', 'court-24',
      'court-25', 'court-26', 'bankruptcy-9', 'bankruptcy-10', 'bankruptcy-14'
    ]
  },
  {
    code: 'BAR4',
    title: 'ขาวิธีพิจารณาความอาญา (วิ.อาญา ศาลแขวง พระธรรมนูญศาล)',
    subtitle: 'ป.วิ.อ. กฎหมายศาลแขวง พยานหลักฐาน และพระธรรมนูญศาลยุติธรรม',
    description: 'ผู้เสียหายโดยนิตินัย อำนาจสอบสวน ศาลแขวง vs ศาลจังหวัด สิทธินำคดีอาญามาฟ้องระงับ คำฟ้องอาญา ม.158(5) พยานบอกเล่า และห้ามพิพากษาเกินคำขอ',
    codes: ['ccp', 'district', 'court'],
    courses: ['LAW3105'],
    hotSections: [
      'ccp-2', 'ccp-15', 'ccp-28', 'ccp-37', 'ccp-39', 'ccp-78', 'ccp-120',
      'ccp-158', 'ccp-161', 'ccp-192', 'ccp-226', 'district-7', 'district-9',
      'district-19', 'district-22', 'court-24', 'court-25'
    ]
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
  ],
  constitution: [
    { start: 1, end: 78, book: 'หมวด 1–5 หลักทั่วไป สิทธิเสรีภาพ และแนวนโยบายแห่งรัฐ' },
    { start: 79, end: 187, book: 'หมวด 6–9 รัฐสภา คณะรัฐมนตรี และศาล' },
    { start: 188, end: 279, book: 'หมวด 10–16 ศาล องค์กรอิสระ และบทเฉพาะกาล' }
  ],
  court: [{ start: 1, end: 100, book: 'พระธรรมนูญศาลยุติธรรม' }],
  district: [{ start: 1, end: 100, book: 'วิธีพิจารณาความอาญาในศาลแขวง' }],
  bankruptcy: [{ start: 1, end: 200, book: 'พระราชบัญญัติล้มละลาย' }],
  labor: [{ start: 1, end: 200, book: 'กฎหมายคุ้มครองแรงงานและแรงงานสัมพันธ์' }],
  consumer: [{ start: 1, end: 100, book: 'กฎหมายคุ้มครองผู้บริโภค' }],
  computer: [{ start: 1, end: 100, book: 'พ.ร.บ.ว่าด้วยการกระทำความผิดเกี่ยวกับคอมพิวเตอร์' }]
};

export function getFallbackHierarchy(code, sectionNum) {
  const n = parseInt(sectionNum, 10);
  const ranges = FALLBACK_HIERARCHIES[code] || [];
  for (const r of ranges) {
    if (n >= r.start && n <= r.end) {
      return [r.book];
    }
  }
  return ['บทบัญญัติหลัก'];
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
