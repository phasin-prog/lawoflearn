import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import mammoth from 'mammoth';
import pLimit from 'p-limit';
import { normalizeThaiText } from './lib/thai-utils.mjs';
import { redactCaseTitle, redactPII } from './lib/redact.mjs';
import { classifyDocType, extractSectionCitations, mapToRUCourses, extractLegalExcerpts } from './lib/legal-parser.mjs';

const execFileAsync = promisify(execFile);

const CASE_SOURCE_DIR = 'C:\\Users\\Admin\\Desktop\\งานคดี';
const OUT_ROOT = path.resolve('data/cases');
const OUT_MD_DIR = path.join(OUT_ROOT, 'md');

const EXCLUDE_DIRS = new Set(['node_modules', '.git', '.next', 'dist', 'build', '.venv', 'venv', '__pycache__']);
const ALLOWED_EXTS = new Set(['.docx', '.pdf', '.md', '.txt']);

async function walkFiles(dir, results = []) {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return results;
  }
  for (const ent of entries) {
    if (ent.name.startsWith('~$')) continue; // skip Word temp lock files
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if (EXCLUDE_DIRS.has(ent.name)) continue;
      await walkFiles(full, results);
    } else if (ent.isFile()) {
      const ext = path.extname(ent.name).toLowerCase();
      results.push({ full, name: ent.name, dir, ext });
    }
  }
  return results;
}

function makeCaseId(relPath) {
  return crypto.createHash('sha1').update(relPath).digest('hex').slice(0, 12);
}

async function extractTextFromFile(file) {
  if (file.ext === '.docx') {
    const res = await mammoth.extractRawText({ path: file.full });
    return res.value || '';
  }
  if (file.ext === '.pdf') {
    const { stdout } = await execFileAsync('pdftotext', ['-enc', 'UTF-8', file.full, '-'], {
      timeout: 15000,
      maxBuffer: 20 * 1024 * 1024
    });
    return stdout || '';
  }
  return await fs.readFile(file.full, 'utf8');
}

async function main() {
  console.log(`Scanning ${CASE_SOURCE_DIR} (read-only)...`);
  await fs.mkdir(OUT_MD_DIR, { recursive: true });

  const allFiles = await walkFiles(CASE_SOURCE_DIR);
  const legacyDocs = [];
  const candidates = [];

  for (const f of allFiles) {
    if (f.ext === '.doc') {
      legacyDocs.push(path.relative(CASE_SOURCE_DIR, f.full));
      continue;
    }
    if (!ALLOWED_EXTS.has(f.ext)) continue;
    // Skip obvious duplicate copies
    if (/\s*-\s*Copy(\s*\(\d+\))?\./i.test(f.name)) continue;
    candidates.push(f);
  }

  // Prefer .docx over .pdf when both share the same folder + stem
  const docxStems = new Set(
    candidates.filter((f) => f.ext === '.docx').map((f) => path.join(f.dir, path.basename(f.name, '.docx')))
  );
  const deduped = candidates.filter((f) => {
    if (f.ext === '.pdf') {
      const stem = path.join(f.dir, path.basename(f.name, '.pdf'));
      if (docxStems.has(stem)) return false;
    }
    return true;
  });

  console.log(`Found ${allFiles.length} files -> ${candidates.length} supported -> ${deduped.length} after deduplication.`);

  const ocrQueue = [];
  const errors = [];
  const casesIndex = [];
  const sectionToCases = new Map();

  const limit = pLimit(8);
  let processed = 0;

  await Promise.all(
    deduped.map((file) =>
      limit(async () => {
        const relPath = path.relative(CASE_SOURCE_DIR, file.full);
        try {
          const raw = await extractTextFromFile(file);
          const norm = normalizeThaiText(raw);

          if (file.ext === '.pdf' && norm.length < 80) {
            ocrQueue.push(relPath);
            return;
          }
          if (norm.length < 150) return;

          const redacted = redactPII(norm);
          const safeTitle = redactCaseTitle(path.basename(file.name, file.ext));
          const docType = classifyDocType(safeTitle, redacted);
          // ไม่เก็บชื่อโฟลเดอร์/ชื่อไฟล์ต้นทาง (อาจมีชื่อบุคคลหรือเลขคดี) ลงใน category
          const category = docType;
          const sections = extractSectionCitations(redacted);
          const courses = mapToRUCourses(file.name, redacted, sections);
          const excerpts = extractLegalExcerpts(redacted);
          const summary = excerpts[0] || redacted.slice(0, 260).replace(/\n+/g, ' ');

          const id = makeCaseId(relPath);
          const mdContent = [
            '---',
            `id: "${id}"`,
            `title: "${safeTitle.replace(/"/g, "'")}"`,
            `docType: "${docType}"`,
            `category: "${category.replace(/"/g, "'")}"`,
            `courses: [${courses.map((c) => `"${c}"`).join(', ')}]`,
            `sections: [${sections.map((s) => `"${s}"`).join(', ')}]`,
            `sourceExt: "${file.ext}"`,
            '---',
            '',
            `# ${safeTitle}`,
            '',
            redacted
          ].join('\n');

          await fs.writeFile(path.join(OUT_MD_DIR, `${id}.md`), mdContent, 'utf8');

          const entry = {
            id,
            title: safeTitle,
            docType,
            category,
            courses,
            sections,
            excerpts,
            summary: summary.slice(0, 280),
            charCount: redacted.length,
            mdFile: `md/${id}.md`
          };
          casesIndex.push(entry);

          for (const secId of sections) {
            if (!sectionToCases.has(secId)) sectionToCases.set(secId, []);
            sectionToCases.get(secId).push({
              id,
              title: safeTitle,
              docType,
              excerpt: excerpts[0] || summary.slice(0, 220)
            });
          }
        } catch (err) {
          errors.push({ file: relPath, error: err.message });
        } finally {
          processed++;
          if (processed % 250 === 0) {
            console.log(`Processed ${processed}/${deduped.length}...`);
          }
        }
      })
    )
  );

  casesIndex.sort((a, b) => b.sections.length - a.sections.length || b.excerpts.length - a.excerpts.length);

  const secMapObj = {};
  for (const [secId, list] of sectionToCases.entries()) {
    secMapObj[secId] = list.slice(0, 15);
  }

  // ลบไฟล์ .md ที่ไม่ได้ถูกสร้างในการรันครั้งนี้ เพื่อไม่ให้มีไฟล์เก่าค้างในดัชนี
  const writtenMd = new Set(casesIndex.map((c) => `${c.id}.md`));
  for (const f of await fs.readdir(OUT_MD_DIR)) {
    if (f.endsWith('.md') && !writtenMd.has(f)) {
      await fs.unlink(path.join(OUT_MD_DIR, f));
    }
  }

  const stats = {
    generatedAt: new Date().toISOString(),
    sourceDir: CASE_SOURCE_DIR,
    totalScanned: allFiles.length,
    deduplicatedInput: deduped.length,
    extractedCases: casesIndex.length,
    linkedSectionsCount: Object.keys(secMapObj).length,
    ocrQueueCount: ocrQueue.length,
    legacyDocCount: legacyDocs.length,
    errorCount: errors.length
  };

  await Promise.all([
    fs.writeFile(path.join(OUT_ROOT, 'cases-index.json'), JSON.stringify(casesIndex, null, 2), 'utf8'),
    fs.writeFile(path.join(OUT_ROOT, 'section-to-cases.json'), JSON.stringify(secMapObj, null, 2), 'utf8'),
    fs.writeFile(path.join(OUT_ROOT, 'ocr-queue.json'), JSON.stringify(ocrQueue, null, 2), 'utf8'),
    fs.writeFile(path.join(OUT_ROOT, 'legacy-doc-queue.json'), JSON.stringify(legacyDocs, null, 2), 'utf8'),
    fs.writeFile(path.join(OUT_ROOT, 'errors.json'), JSON.stringify(errors.slice(0, 200), null, 2), 'utf8'),
    fs.writeFile(path.join(OUT_ROOT, 'stats.json'), JSON.stringify(stats, null, 2), 'utf8')
  ]);

  console.log('=== EXTRACTION COMPLETE ===');
  console.log(stats);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
