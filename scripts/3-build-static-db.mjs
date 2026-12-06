import fs from 'node:fs/promises';
import path from 'node:path';
import { thaiToArabic } from './lib/thai-utils.mjs';
import { BAR_EXAM_BRANCHES, CODE_META, RU_COURSES } from './lib/law-hierarchy.mjs';

const LAWS_DIR = path.resolve('data/laws');
const CASES_DIR = path.resolve('data/cases');
const OUT_DB_DIR = path.resolve('web/public/db');

const CURATED_PHRASES = [
  {
    phrase: 'โดยความสงบและโดยเปิดเผยด้วยเจตนาเป็นเจ้าของ',
    category: 'ทรัพย์สิน / ครอบครองปรปักษ์',
    course: 'LAW2101',
    meaning: 'องค์ประกอบหลักของ ป.พ.พ. มาตรา 1382: ไม่ถูกคัดค้าน (สงบ), ไม่ปิดบังซ่อนเร้น (เปิดเผย), และยึดถือเพื่อตนไม่ใช่เช่าหรืออาศัย',
    usage: 'ใช้บรรยายฟ้องหรือคำร้องขอแสดงกรรมสิทธิ์ที่ดินโดยการครอบครองปรปักษ์'
  },
  {
    phrase: 'จงใจหรือประมาทเลินเล่อ ทำต่อบุคคลอื่นโดยผิดกฎหมาย',
    category: 'หนี้ / ละเมิด',
    course: 'LAW2102',
    meaning: 'องค์ประกอบความรับผิดฐานละเมิดตาม ป.พ.พ. มาตรา 420 ที่ต้องพิสูจน์ทั้งการกระทำ ความเสียหาย และความสัมพันธ์ระหว่างการกระทำกับผล',
    usage: 'ใช้ตั้งต้นคำฟ้องเรียกค่าสินไหมทดแทนทางแพ่ง'
  },
  {
    phrase: 'ผิดนัดไม่ชำระหนี้ตามกำหนด',
    category: 'หนี้ / ผิดนัด',
    course: 'LAW2102',
    meaning: 'ลูกหนี้ไม่ชำระหนี้เมื่อถึงกำหนด (ป.พ.พ. ม.204) ทำให้เจ้าหนี้มีสิทธิเรียกดอกเบี้ยผิดนัดและบังคับชำระหนี้ได้',
    usage: 'ใช้บรรยายฟ้องคดีกู้ยืม เช่าซื้อ หรือผิดสัญญาต่างตอบแทน'
  },
  {
    phrase: 'ไม่มีอำนาจฟ้อง / ฟ้องเคลือบคลุม',
    category: 'วิธีพิจารณาความแพ่ง',
    course: 'LAW3104',
    meaning: 'ข้อต่อสู้สำคัญในคำให้การจำเลย ตาม ป.วิ.พ. ม.55 (ไม่มีข้อโต้แย้งสิทธิ) และ ม.172 วรรคสอง (ไม่แสดงสภาพแห่งข้อหาและคำขอบังคับให้ชัดแจ้ง)',
    usage: 'ใช้ในคำให้การจำเลยเพื่อขอให้ศาลยกฟ้องโดยไม่ต้องสืบพยานในประเด็นปลีกย่อย'
  },
  {
    phrase: 'ขอศาลได้โปรดพิพากษาให้...',
    category: 'คำขอท้ายฟ้อง',
    course: 'LAW3104',
    meaning: 'ถ้อยคำมาตรฐานในส่วนคำขอท้ายคำฟ้องแพ่ง เพื่อกำหนดขอบเขตสิ่งที่โจทก์ต้องการให้ศาลบังคับ (ศาลจะพิพากษาเกินคำขอไม่ได้ตาม ป.วิ.พ. ม.142)',
    usage: 'วางไว้ตอนท้ายสุดของคำฟ้องก่อนลงชื่อโจทก์/ทนายความ'
  },
  {
    phrase: 'พิเคราะห์พยานหลักฐานของโจทก์และจำเลยแล้ว ข้อเท็จจริงรับฟังได้ว่า...',
    category: 'สำนวนคำพิพากษา',
    course: 'LAW3104',
    meaning: 'วลีขึ้นต้นส่วนวินิจฉัยของศาล หลังจากชั่งน้ำหนักพยานหลักฐานทั้งสองฝ่ายแล้ว',
    usage: 'ใช้อ่านจับประเด็นข้อเท็จจริงยุติในคำพิพากษาศาลชั้นต้น อุทธรณ์ และฎีกา'
  },
  {
    phrase: 'โดยทุจริต เพื่อแสวงหาประโยชน์ที่มิควรได้โดยชอบด้วยกฎหมาย',
    category: 'กฎหมายอาญา',
    course: 'LAW3101',
    meaning: 'มูลเหตุจูงใจพิเศษ (เจตนาพิเศษ) ในความผิดเกี่ยวกับทรัพย์ เช่น ลักทรัพย์ (ป.อ. ม.334) หรือฉ้อโกง (ม.341)',
    usage: 'ต้องบรรยายให้ครบถ้วนในคำฟ้องอาญาตาม ป.วิ.อ. ม.158(5) มิฉะนั้นฟ้องขาดองค์ประกอบความผิด'
  },
  {
    phrase: 'ขอทุเลาการบังคับคดีไว้ก่อนในระหว่างอุทธรณ์',
    category: 'อุทธรณ์ / บังคับคดี',
    course: 'LAW3104',
    meaning: 'คำร้องขอให้ศาลอุทธรณ์สั่งชะลอการยึด/อายัดทรัพย์ตามคำพิพากษาศาลชั้นต้นระหว่างรอผลอุทธรณ์',
    usage: 'ยื่นพร้อมคำฟ้องอุทธรณ์โดยแสดงเหตุผลว่าหากบังคับคดีไปก่อนจะเสียหายยากแก่การเยียวยาภายหลัง'
  },
  {
    phrase: 'แสดงเจตนาลวงโดยสมรู้กับคู่กรณีอีกฝ่ายหนึ่ง',
    category: 'นิติกรรมและสัญญา',
    course: 'LAW1103',
    meaning: 'การทำนิติกรรมแกล้งทำขึ้นโดยไม่มีเจตนาผูกพันจริง ตกเป็นโมฆะตาม ป.พ.พ. ม.155 วรรคหนึ่ง',
    usage: 'ใช้ต่อสู้คดีโอนทรัพย์สินหนีหนี้หรือทำสัญญานิติกรรมอำพราง'
  },
  {
    phrase: 'บอกเลิกสัญญาและเรียกทรัพย์สินที่เช่าซื้อคืน',
    category: 'เอกเทศสัญญา (เช่าซื้อ)',
    course: 'LAW2103',
    meaning: 'สิทธิของเจ้าของทรัพย์ในสัญญาเช่าซื้อเมื่อผู้เช่าซื้อผิดนัดชำระค่าเช่าซื้อสองคราวติด ๆ กันตาม ป.พ.พ. ม.574',
    usage: 'ใช้ในคำฟ้องคดีเช่าซื้อรถยนต์/เครื่องจักรกล'
  }
];

function getCCCBucket(sectionStr) {
  const n = parseInt(thaiToArabic(sectionStr), 10);
  if (n <= 193) return 'ccc-b1';
  if (n <= 452) return 'ccc-b2';
  if (n <= 1011) return 'ccc-b3a';
  if (n <= 1297) return 'ccc-b3b';
  if (n <= 1434) return 'ccc-b4';
  if (n <= 1598) return 'ccc-b5';
  return 'ccc-b6';
}

function buildHierarchyTree(sections) {
  const bookMap = new Map();
  for (const s of sections) {
    const h0 = (s.hierarchy && s.hierarchy[0]) || 'บทบัญญัติทั่วไป';
    const h1 = (s.hierarchy && s.hierarchy[1]) || 'มาตราในหมวดนี้';
    if (!bookMap.has(h0)) bookMap.set(h0, new Map());
    const subMap = bookMap.get(h0);
    if (!subMap.has(h1)) subMap.set(h1, []);
    subMap.get(h1).push({
      id: s.id,
      section: s.section,
      sectionThai: s.sectionThai,
      preview: (s.text || '').replace(/^มาตรา\s*[0-9๐-๙/]+\s*/, '').slice(0, 75),
      shard: s.shard
    });
  }

  const tree = [];
  for (const [bookTitle, subMap] of bookMap.entries()) {
    const children = [];
    for (const [subTitle, secs] of subMap.entries()) {
      children.push({ title: subTitle, count: secs.length, sections: secs });
    }
    const total = children.reduce((acc, c) => acc + c.count, 0);
    tree.push({ title: bookTitle, count: total, children });
  }
  return tree;
}

async function main() {
  await fs.mkdir(path.join(OUT_DB_DIR, 'laws'), { recursive: true });
  await fs.mkdir(path.join(OUT_DB_DIR, 'hierarchy'), { recursive: true });
  await fs.mkdir(path.join(OUT_DB_DIR, 'cases'), { recursive: true });

  const lawCatalog = JSON.parse(await fs.readFile(path.join(LAWS_DIR, 'catalog.json'), 'utf8'));
  const casesIndex = JSON.parse(await fs.readFile(path.join(CASES_DIR, 'cases-index.json'), 'utf8'));
  const sectionToCases = JSON.parse(await fs.readFile(path.join(CASES_DIR, 'section-to-cases.json'), 'utf8'));
  const caseStats = JSON.parse(await fs.readFile(path.join(CASES_DIR, 'stats.json'), 'utf8'));

  const searchDocs = [];
  const shardManifest = {};

  for (const cMeta of lawCatalog.codes) {
    const code = cMeta.code;
    const rawLaw = JSON.parse(await fs.readFile(path.join(LAWS_DIR, `${code}.json`), 'utf8'));
    const sections = rawLaw.sections || [];

    const shards = new Map();
    for (const sec of sections) {
      const shardKey = code === 'ccc' ? getCCCBucket(sec.section) : code;
      const caseLinks = sectionToCases[sec.id] || [];
      const compactSec = {
        id: sec.id,
        code: sec.code,
        section: sec.section,
        sectionThai: sec.sectionThai,
        text: sec.text,
        hierarchy: sec.hierarchy || [],
        relatedSections: sec.relatedSections || [],
        ruCourses: sec.ruCourses || [],
        isRepealed: Boolean(sec.isRepealed),
        caseCount: caseLinks.length,
        shard: shardKey
      };

      if (!shards.has(shardKey)) shards.set(shardKey, []);
      shards.get(shardKey).push(compactSec);

      searchDocs.push({
        id: sec.id,
        code: sec.code,
        sec: sec.section,
        secTh: sec.sectionThai,
        shard: shardKey,
        snippet: (sec.text || '').slice(0, 180),
        courses: sec.ruCourses || [],
        caseCount: caseLinks.length
      });

      sec.shard = shardKey;
    }

    shardManifest[code] = [...shards.keys()];
    for (const [shardKey, list] of shards.entries()) {
      await fs.writeFile(
        path.join(OUT_DB_DIR, 'laws', `${shardKey}.json`),
        JSON.stringify(list),
        'utf8'
      );
    }

    const tree = buildHierarchyTree(sections);
    await fs.writeFile(
      path.join(OUT_DB_DIR, 'hierarchy', `${code}.json`),
      JSON.stringify({ code, shortName: cMeta.shortName, name: cMeta.name, tree }),
      'utf8'
    );
  }

  // Curate top 400 richest cases (preferring those with excerpts and section citations)
  const curatedCases = casesIndex
    .filter((c) => c.excerpts && c.excerpts.length > 0 && c.sections && c.sections.length > 0)
    .slice(0, 400);

  // Fallback if fewer than 400 matched strict filter
  const finalCases = curatedCases.length >= 150 ? curatedCases : casesIndex.slice(0, 400);

  const compactBySection = {};
  for (const [secId, list] of Object.entries(sectionToCases)) {
    compactBySection[secId] = list.slice(0, 5);
  }

  // Enrich RU courses with live counts
  const enrichedCourses = RU_COURSES.map((course) => {
    const linkedCases = finalCases.filter((c) => c.courses.includes(course.code)).length;
    const linkedSections = searchDocs.filter((d) => d.courses.includes(course.code)).length;
    return {
      ...course,
      linkedCasesCount: linkedCases,
      linkedSectionsCount: linkedSections
    };
  });

  // Enrich Bar Exam branches with live counts
  const enrichedBarBranches = BAR_EXAM_BRANCHES.map((branch) => {
    const linkedCases = finalCases.filter((c) =>
      c.courses.some((cr) => branch.courses.includes(cr))
    ).length;
    const linkedSections = searchDocs.filter((d) => branch.codes.includes(d.code)).length;
    return {
      ...branch,
      linkedCasesCount: linkedCases,
      linkedSectionsCount: linkedSections
    };
  });

  const outCatalog = {
    generatedAt: new Date().toISOString(),
    codes: lawCatalog.codes,
    shardManifest,
    courses: enrichedCourses,
    barBranches: enrichedBarBranches,
    stats: {
      totalSections: searchDocs.length,
      totalArchiveFiles: caseStats.totalScanned,
      extractedCases: caseStats.extractedCases,
      curatedCases: finalCases.length,
      linkedSectionsCount: caseStats.linkedSectionsCount
    }
  };

  await Promise.all([
    fs.writeFile(path.join(OUT_DB_DIR, 'catalog.json'), JSON.stringify(outCatalog, null, 2), 'utf8'),
    fs.writeFile(path.join(OUT_DB_DIR, 'cases', 'index.json'), JSON.stringify(finalCases), 'utf8'),
    fs.writeFile(path.join(OUT_DB_DIR, 'cases', 'by-section.json'), JSON.stringify(compactBySection), 'utf8'),
    fs.writeFile(path.join(OUT_DB_DIR, 'phrases.json'), JSON.stringify(CURATED_PHRASES, null, 2), 'utf8'),
    fs.writeFile(path.join(OUT_DB_DIR, 'search-docs.json'), JSON.stringify(searchDocs), 'utf8')
  ]);

  console.log('=== STATIC DB BUILD COMPLETE ===');
  console.log(outCatalog.stats);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
