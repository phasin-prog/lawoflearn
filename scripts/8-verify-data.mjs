import fs from 'node:fs';
import path from 'node:path';
import { redactCaseTitle, redactPII } from './lib/redact.mjs';

/**
 * ตรวจความถูกต้องของฐานข้อมูลStatic ใน web/public/db:
 * 1) ความสอดคล้องของตัวบท / ผังมาตรา / search-docs
 * 2) การอ้างอิง sectionId ข้ามไฟล์ (คดี ฎีกา ตระกูลมาตรา guides glossary)
 * 3) การสแกน PII ตกค้าง (เลขบัตร/โทร/อีเมล/ชื่อในชื่อเรื่องและ metadata)
 * ออกจากโปรแกรมด้วยรหัส 1 หากพบข้อผิดพลาด (ใช้ใน CI / ก่อน deploy)
 */
const ROOT = path.resolve('web/public/db');
const read = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const errors = [];
const fail = (msg) => errors.push(msg);

const catalog = read('catalog.json');
const ids = new Set();
const shardOf = new Map();
const perCode = {};

for (const [code, shards] of Object.entries(catalog.shardManifest || {})) {
  perCode[code] = 0;
  if (!Array.isArray(shards) || shards.length === 0) fail(`shardManifest.${code} ว่าง`);
  for (const shardKey of shards) {
    const file = path.join(ROOT, 'laws', `${shardKey}.json`);
    if (!fs.existsSync(file)) {
      fail(`ไม่พบไฟล์ laws/${shardKey}.json`);
      continue;
    }
    const list = JSON.parse(fs.readFileSync(file, 'utf8'));
    for (const s of list) {
      perCode[code] += 1;
      if (ids.has(s.id)) fail(`sectionId ซ้ำ: ${s.id}`);
      ids.add(s.id);
      shardOf.set(s.id, s.shard);
      if (s.id !== `${s.code}-${s.section}`) fail(`id ไม่ตรง code-section: ${s.id}`);
      if (s.shard !== shardKey) fail(`shard field ไม่ตรงไฟล์: ${s.id} (${s.shard} != ${shardKey})`);
      if (!s.text || s.text.trim().length < 10) fail(`ข้อความตัวบทว่าง/สั้นผิดปกติ: ${s.id}`);
    }
  }
}
for (const c of catalog.codes || []) {
  if ((c.totalSections ?? 0) !== perCode[c.code]) {
    fail(`จำนวนมาตราของ ${c.code} ไม่ตรง: meta ${c.totalSections} != actual ${perCode[c.code]}`);
  }
}

// hierarchy
let hierarchyRefs = 0;
for (const c of catalog.codes || []) {
  const h = read(`hierarchy/${c.code}.json`);
  for (const book of h.tree || []) {
    for (const sub of book.children || []) {
      for (const it of sub.sections || []) {
        hierarchyRefs += 1;
        if (!ids.has(it.id)) fail(`hierarchy ${c.code} ชี้มาตราที่ไม่มีอยู่: ${it.id}`);
        else if (shardOf.get(it.id) !== it.shard) fail(`hierarchy shard ไม่ตรง: ${it.id}`);
      }
    }
  }
}

// search docs
const docs = read('search-docs.json');
const docIds = new Set();
for (const d of docs) {
  if (docIds.has(d.id)) fail(`search-docs ซ้ำ: ${d.id}`);
  docIds.add(d.id);
  if (!ids.has(d.id)) fail(`search-docs ชี้มาตราที่ไม่มีอยู่: ${d.id}`);
}
if (docs.length !== ids.size) fail(`search-docs ${docs.length} != laws ${ids.size}`);

// laws relatedSections
let relatedRefs = 0;
for (const shards of Object.values(catalog.shardManifest || {})) {
  for (const shardKey of shards) {
    const file = path.join(ROOT, 'laws', `${shardKey}.json`);
    if (!fs.existsSync(file)) continue;
    for (const s of JSON.parse(fs.readFileSync(file, 'utf8'))) {
      for (const r of s.relatedSections || []) {
        relatedRefs += 1;
        if (!ids.has(r)) fail(`relatedSections ของ ${s.id} ชี้มาตราที่ไม่มีอยู่: ${r}`);
      }
    }
  }
}

// cases
const cases = read('cases/index.json');
const caseIds = new Set();
let caseRefs = 0;
for (const c of cases) {
  if (caseIds.has(c.id)) fail(`case id ซ้ำ: ${c.id}`);
  caseIds.add(c.id);
  for (const s of c.sections || []) {
    caseRefs += 1;
    if (!ids.has(s)) fail(`case ${c.id} อ้างมาตราที่ไม่มีอยู่: ${s}`);
  }
  if (c.category && c.category !== c.docType) {
    fail(`case ${c.id} category ไม่ถูก sanitize (${c.category})`);
  }
}
const bySection = read('cases/by-section.json');
let bsLinks = 0;
for (const [secId, links] of Object.entries(bySection)) {
  if (!ids.has(secId)) fail(`cases/by-section ชี้มาตราที่ไม่มีอยู่: ${secId}`);
  for (const l of links) {
    bsLinks += 1;
    if (!caseIds.has(l.id)) fail(`cases/by-section ${secId} อ้างคดีที่ไม่มีใน index: ${l.id}`);
    if (!ids.has(secId)) continue;
  }
}

// dekas
const dekas = read('dekas/index.json');
const dekaIds = new Set();
let dekaRefs = 0;
for (const d of dekas) {
  if (dekaIds.has(d.id)) fail(`deka id ซ้ำ: ${d.id}`);
  dekaIds.add(d.id);
  for (const s of d.sections || []) {
    dekaRefs += 1;
    if (!ids.has(s)) fail(`deka ${d.id} อ้างมาตราที่ไม่มีอยู่: ${s}`);
  }
}
const dekaBySection = read('dekas/by-section.json');
for (const [secId, cluster] of Object.entries(dekaBySection)) {
  if (!ids.has(secId)) fail(`dekas/by-section ชี้มาตราที่ไม่มีอยู่: ${secId}`);
  for (const did of cluster.dekaIds || []) {
    if (!dekaIds.has(did)) fail(`dekas/by-section ${secId} อ้างฎีกาที่ไม่มี: ${did}`);
  }
  for (const co of cluster.coSections || []) {
    if (!ids.has(co)) fail(`dekas/by-section ${secId} coSections ชี้มาตราที่ไม่มี: ${co}`);
  }
}

// families / guides / writing kit
const families = read('families.json');
for (const f of families) {
  if (!ids.has(f.root.sectionId)) fail(`family ${f.id} root ไม่อยู่ในตัวบท: ${f.root.sectionId}`);
  for (const b of f.branches || []) {
    for (const n of b.nodes || []) {
      if (!ids.has(n.sectionId)) fail(`family ${f.id} node ไม่อยู่ในตัวบท: ${n.sectionId}`);
    }
  }
}
const guides = read('section-guides.json');
for (const key of Object.keys(guides)) {
  if (!ids.has(key)) fail(`section-guides มี key ที่ไม่มีในตัวบท: ${key}`);
}
const kit = read('writing-kit.json');
for (const g of kit.glossary || []) {
  for (const s of g.relatedSections || []) {
    if (!ids.has(s)) fail(`glossary ${g.id} relatedSections ไม่มีในตัวบท: ${s}`);
  }
}

// PII scan across all JSON files
const jsonFiles = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.json')) jsonFiles.push(p);
  }
})(ROOT);
const idCardRe = /(?<![\da-fA-F])[0-9๐-๙]{13}(?![\da-fA-F])/g;
const phoneRe = /(?<![\da-fA-F])0[689]\d[-\s]?\d{3}[-\s]?\d{4}(?![\da-fA-F])/g;
const emailRe = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
for (const f of jsonFiles) {
  const txt = fs.readFileSync(f, 'utf8');
  const rel = path.relative(ROOT, f);
  if (idCardRe.test(txt)) fail(`พบเลขบัตรประชาชน 13 หลักใน ${rel}`);
  idCardRe.lastIndex = 0;
  if (phoneRe.test(txt)) fail(`พบเบอร์โทรศัพท์ใน ${rel}`);
  phoneRe.lastIndex = 0;
  if (emailRe.test(txt)) fail(`พบอีเมลใน ${rel}`);
  emailRe.lastIndex = 0;
}

// ตรวจว่า metadata ชื่อเรื่อง/เนื้อหาคดีไม่เหลือรูปแบบ PII ที่ตัว redactor ต้องจับได้อีก
let piiResidual = 0;
for (const c of cases) {
  const titleRedacted = redactCaseTitle(c.title || '');
  if (titleRedacted !== (c.title || '')) {
    piiResidual += 1;
    if (piiResidual <= 10) fail(`title ยังมี PII: ${c.id} (${c.title})`);
  }
  for (const field of ['summary', ...((c.excerpts || []).map((_, i) => `excerpts[${i}]`))]) {
    const value = field === 'summary' ? c.summary : c.excerpts[Number(field.match(/\d+/)[0])];
    const redacted = redactPII(value || '');
    if (redacted !== (value || '')) {
      piiResidual += 1;
      if (piiResidual <= 10) fail(`case ${c.id} ${field} ยังมี PII/ถูกแก้ได้ด้วย redactor`);
    }
  }
}
for (const links of Object.values(bySection)) {
  for (const l of links) {
    if (redactCaseTitle(l.title || '') !== (l.title || '')) {
      piiResidual += 1;
      if (piiResidual <= 10) fail(`by-section title ยังมี PII: ${l.id}`);
    }
  }
}

if (errors.length > 0) {
  console.error(`DATA VERIFY FAILED (${errors.length} ปัญหา)`);
  for (const e of errors.slice(0, 50)) console.error(' -', e);
  if (errors.length > 50) console.error(` ...และอีก ${errors.length - 50} ปัญหา`);
  process.exit(1);
}

console.log('=== DATA VERIFY PASSED ===');
console.log({
  laws: ids.size,
  perCode,
  hierarchyRefs,
  searchDocs: docs.length,
  relatedRefs,
  cases: cases.length,
  caseRefs,
  caseBySectionKeys: Object.keys(bySection).length,
  caseBySectionLinks: bsLinks,
  dekas: dekas.length,
  dekaRefs,
  dekaBySectionKeys: Object.keys(dekaBySection).length,
  families: families.length,
  guides: Object.keys(guides).length,
  glossary: (kit.glossary || []).length
});
