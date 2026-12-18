import fs from 'node:fs/promises';
import path from 'node:path';
import { redactCaseTitle, redactPII } from './lib/redact.mjs';
import { classifyDocType, extractSectionCitations, mapToRUCourses, extractLegalExcerpts } from './lib/legal-parser.mjs';

/**
 * ปกปิดข้อมูลส่วนบุคคลซ้ำด้วยกฎล่าสุด (scripts/lib/redact.mjs) บนไฟล์ที่สกัดไว้แล้ว
 * ใน data/cases/md โดยไม่ต้องอ่านโฟลเดอร์ต้นทางซ้ำ และสร้างดัชนีคดีใหม่ให้ตรงกัน
 * ใช้หลังปรับปรุงกฎใน redact.mjs: npm run redact:cases
 */
const CASES_ROOT = path.resolve('data/cases');
const MD_DIR = path.join(CASES_ROOT, 'md');

function fmField(fm, key) {
  const m = fm.match(new RegExp(`^${key}:\\s*"(.*)"$`, 'm'));
  return m ? m[1] : '';
}

async function main() {
  const files = (await fs.readdir(MD_DIR)).filter((f) => f.endsWith('.md'));
  console.log(`Reredacting ${files.length} extracted cases...`);

  const casesIndex = [];
  const sectionToCases = new Map();
  let changed = 0;

  for (const file of files) {
    const full = path.join(MD_DIR, file);
    const original = await fs.readFile(full, 'utf8');
    const fmMatch = original.match(/^---\n([\s\S]*?)\n---\n/);
    if (!fmMatch) continue;
    const fm = fmMatch[1];
    const id = fmField(fm, 'id') || path.basename(file, '.md');
    const title = fmField(fm, 'title');
    const sourceExt = fmField(fm, 'sourceExt') || '.docx';

    let body = original.slice(fmMatch[0].length);
    body = body.replace(/^# .*\n/, '').replace(/^\n+/, '');

    const redacted = redactPII(body);
    const safeTitle = redactCaseTitle(title);
    if (redacted !== body || safeTitle !== title) changed++;

    const docType = classifyDocType(safeTitle, redacted);
    // ฟิลด์ category เดิมเก็บชื่อโฟลเดอร์/ชื่อไฟล์ต้นทางซึ่งมีชื่อบุคคลและเลขคดี
    // และไม่ได้แสดงใน UI — ใช้ประเภทเอกสารที่ผ่านการจำแนกแทนเพื่อความปลอดภัยตาม PDPA
    const safeCategory = docType;
    const sections = extractSectionCitations(redacted);
    const courses = mapToRUCourses(safeTitle, redacted, sections);
    const excerpts = extractLegalExcerpts(redacted);
    const summary = excerpts[0] || redacted.slice(0, 260).replace(/\n+/g, ' ');

    const mdContent = [
      '---',
      `id: "${id}"`,
      `title: "${safeTitle.replace(/"/g, "'")}"`,
      `docType: "${docType}"`,
      `category: "${safeCategory.replace(/"/g, "'")}"`,
      `courses: [${courses.map((c) => `"${c}"`).join(', ')}]`,
      `sections: [${sections.map((s) => `"${s}"`).join(', ')}]`,
      `sourceExt: "${sourceExt}"`,
      '---',
      '',
      `# ${safeTitle}`,
      '',
      redacted
    ].join('\n');
    await fs.writeFile(full, mdContent, 'utf8');

    casesIndex.push({
      id,
      title: safeTitle,
      docType,
      category: safeCategory,
      courses,
      sections,
      excerpts,
      summary: summary.slice(0, 280),
      charCount: redacted.length,
      mdFile: `md/${id}.md`
    });

    for (const secId of sections) {
      if (!sectionToCases.has(secId)) sectionToCases.set(secId, []);
      sectionToCases.get(secId).push({
        id,
        title: safeTitle,
        docType,
        excerpt: excerpts[0] || summary.slice(0, 220)
      });
    }
  }

  casesIndex.sort((a, b) => b.sections.length - a.sections.length || b.excerpts.length - a.excerpts.length);

  const secMapObj = {};
  for (const [secId, list] of sectionToCases.entries()) {
    secMapObj[secId] = list.slice(0, 15);
  }

  let prevStats = {};
  try {
    prevStats = JSON.parse(await fs.readFile(path.join(CASES_ROOT, 'stats.json'), 'utf8'));
  } catch {
    prevStats = {};
  }
  const stats = {
    ...prevStats,
    generatedAt: new Date().toISOString(),
    extractedCases: casesIndex.length,
    linkedSectionsCount: Object.keys(secMapObj).length,
    reredactedChangedFiles: changed
  };

  await Promise.all([
    fs.writeFile(path.join(CASES_ROOT, 'cases-index.json'), JSON.stringify(casesIndex, null, 2), 'utf8'),
    fs.writeFile(path.join(CASES_ROOT, 'section-to-cases.json'), JSON.stringify(secMapObj, null, 2), 'utf8'),
    fs.writeFile(path.join(CASES_ROOT, 'stats.json'), JSON.stringify(stats, null, 2), 'utf8')
  ]);

  console.log('=== REREDACT COMPLETE ===');
  console.log({ files: files.length, changed, extractedCases: casesIndex.length, linkedSectionsCount: stats.linkedSectionsCount });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
