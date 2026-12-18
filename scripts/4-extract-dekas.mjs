import fs from 'node:fs/promises';
import path from 'node:path';
import { thaiToArabic, arabicToThai, normalizeThaiText } from './lib/thai-utils.mjs';
import { redactPII } from './lib/redact.mjs';
import { extractSectionCitations } from './lib/legal-parser.mjs';
import { LANDMARK_DEKAS } from './lib/landmark-dekas.mjs';

const CASES_DIR = path.resolve('data/cases');
const LAWS_DIR = path.resolve('data/laws');
const OUT_DEKA_DIR = path.resolve('web/public/db/dekas');

const DEKA_RE = /(?:คำพิพากษา(?:ศาล)?ฎีกาที่|ฎีกาที่)\s*([0-9๐-๙]{1,6}\s*\/\s*[0-9๐-๙]{2,4})/g;

async function main() {
  await fs.mkdir(OUT_DEKA_DIR, { recursive: true });

  const casesIndex = JSON.parse(await fs.readFile(path.join(CASES_DIR, 'cases-index.json'), 'utf8'));
  const archiveMap = new Map();

  // ชุด sectionId ที่มีอยู่จริงในตัวบท ใช้ตัดการอ้างอิงที่ parser อ่านโค้ดผิด
  const lawCatalog = JSON.parse(await fs.readFile(path.join(LAWS_DIR, 'catalog.json'), 'utf8'));
  const validSectionIds = new Set();
  for (const c of lawCatalog.codes) {
    const rawLaw = JSON.parse(await fs.readFile(path.join(LAWS_DIR, `${c.code}.json`), 'utf8'));
    for (const sec of rawLaw.sections || []) validSectionIds.add(sec.id);
  }
  let droppedSectionRefs = 0;
  const filterSections = (ids) => {
    const raw = ids || [];
    const kept = raw.filter((id) => validSectionIds.has(id));
    droppedSectionRefs += raw.length - kept.length;
    return [...new Set(kept)];
  };

  for (const c of casesIndex) {
    let mdText = '';
    try {
      mdText = await fs.readFile(path.join(CASES_DIR, c.mdFile), 'utf8');
    } catch {
      continue;
    }

    const paragraphs = mdText.split(/\n{2,}/);
    for (const para of paragraphs) {
      const matches = [...para.matchAll(DEKA_RE)];
      if (matches.length === 0) continue;

      const cleanPara = redactPII(normalizeThaiText(para)).replace(/^---[\s\S]*?---\s*/, '');
      const paraSections = extractSectionCitations(cleanPara);
      const linkedSections =
        paraSections.length > 0
          ? filterSections(paraSections).slice(0, 8)
          : filterSections((c.sections || []).slice(0, 4));

      for (const m of matches) {
        const rawNo = thaiToArabic(m[1]).replace(/\s+/g, '');
        if (!/^\d+\/\d{2,4}$/.test(rawNo)) continue;
        const id = `deka-${rawNo.replace('/', '-')}`;

        const existing = archiveMap.get(id);
        const snippet = cleanPara.length > 360 ? `${cleanPara.slice(0, 357)}...` : cleanPara;

        if (!existing) {
          archiveMap.set(id, {
            id,
            dekaNo: rawNo,
            dekaNoThai: arabicToThai(rawNo),
            title: `อ้างอิงในคดี: ${c.title.slice(0, 70)}`,
            issue: `แนวฎีกาที่ถูกยกอ้างใน${c.docType}`,
            holding: snippet,
            relationType: 'ปรับบทคู่',
            level: linkedSections.length >= 3 ? 'เนติบัณฑิต' : 'พื้นฐาน',
            sections: [...new Set(linkedSections)],
            courses: [...new Set(c.courses || [])],
            source: 'archive',
            citationCount: 1
          });
        } else {
          existing.citationCount += 1;
          existing.sections = [...new Set([...existing.sections, ...linkedSections])].slice(0, 10);
          existing.courses = [...new Set([...existing.courses, ...(c.courses || [])])];
          if (snippet.length > existing.holding.length && snippet.length <= 380) {
            existing.holding = snippet;
          }
        }
      }
    }
  }

  // Merge landmark Dekas + archive Dekas
  const mergedMap = new Map(archiveMap);
  for (const lm of LANDMARK_DEKAS) {
    const existing = mergedMap.get(lm.id);
    if (existing) {
      mergedMap.set(lm.id, {
        ...lm,
        sections: [...new Set([...lm.sections, ...existing.sections])].slice(0, 10),
        courses: [...new Set([...lm.courses, ...existing.courses])],
        source: 'both',
        citationCount: existing.citationCount
      });
    } else {
      mergedMap.set(lm.id, { ...lm });
    }
  }

  const dekaList = [...mergedMap.values()]
    .map((d) => ({ ...d, sections: filterSections(d.sections).slice(0, 10) }))
    .sort((a, b) => {
      const rank = (s) => (s === 'both' ? 3 : s === 'landmark' ? 2 : 1);
      return b.citationCount - a.citationCount || rank(b.source) - rank(a.source);
    });

  // Build section -> { dekaIds, coSections }
  const secDekaMap = new Map();
  for (const d of dekaList) {
    for (const secId of d.sections) {
      if (!secDekaMap.has(secId)) {
        secDekaMap.set(secId, { dekaIds: [], coSet: new Map() });
      }
      const bucket = secDekaMap.get(secId);
      bucket.dekaIds.push(d.id);
      for (const other of d.sections) {
        if (other !== secId) {
          bucket.coSet.set(other, (bucket.coSet.get(other) || 0) + 1);
        }
      }
    }
  }

  const bySection = {};
  for (const [secId, bucket] of secDekaMap.entries()) {
    const coSections = [...bucket.coSet.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([id]) => id);
    bySection[secId] = {
      dekaIds: bucket.dekaIds,
      coSections
    };
  }

  await Promise.all([
    fs.writeFile(path.join(OUT_DEKA_DIR, 'index.json'), JSON.stringify(dekaList), 'utf8'),
    fs.writeFile(path.join(OUT_DEKA_DIR, 'by-section.json'), JSON.stringify(bySection), 'utf8')
  ]);

  console.log('=== DEKA MAP BUILD COMPLETE ===');
  console.log({
    totalDekas: dekaList.length,
    fromArchiveOnly: dekaList.filter((d) => d.source === 'archive').length,
    fromLandmarkOnly: dekaList.filter((d) => d.source === 'landmark').length,
    inBoth: dekaList.filter((d) => d.source === 'both').length,
    linkedSections: Object.keys(bySection).length,
    droppedSectionRefs
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
