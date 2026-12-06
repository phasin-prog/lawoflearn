import fs from 'node:fs/promises';
import path from 'node:path';
import * as cheerio from 'cheerio';
import { thaiToArabic, arabicToThai, normalizeThaiText } from './lib/thai-utils.mjs';
import { CODE_META, getFallbackHierarchy, getRUCoursesForSection } from './lib/law-hierarchy.mjs';

const RAW_CACHE_DIR = path.resolve('data/raw-cache/drthawip');
const LAWS_OUT_DIR = path.resolve('data/laws');

const DRTHAWIP_BOOKS = {
  ccc: {
    startUrl: 'https://www.drthawip.com/civilandcommercialcode/004',
    pathPrefix: '/civilandcommercialcode/'
  },
  pc: {
    startUrl: 'https://www.drthawip.com/criminalcode/0001',
    pathPrefix: '/criminalcode/'
  },
  cpc: {
    startUrl: 'https://www.drthawip.com/civilprocedurecode/002',
    pathPrefix: '/civilprocedurecode/'
  },
  ccp: {
    startUrl: 'https://www.drthawip.com/criminalprocedurecode/00',
    pathPrefix: '/criminalprocedurecode/'
  },
  constitution: {
    startUrl: 'https://www.drthawip.com/constitution/002',
    pathPrefix: '/constitution/'
  },
  court: {
    startUrl: 'https://www.drthawip.com/courtlaw/002',
    pathPrefix: '/courtlaw/'
  },
  district: {
    startUrl: 'https://www.drthawip.com/districtcourtlaw/002',
    pathPrefix: '/districtcourtlaw/'
  },
  bankruptcy: {
    startUrl: 'https://www.drthawip.com/bankruptcylaw/002',
    pathPrefix: '/bankruptcylaw/'
  },
  labor: {
    startUrl: 'https://www.drthawip.com/laborlaw/002',
    pathPrefix: '/laborlaw/'
  },
  consumer: {
    startUrl: 'https://www.drthawip.com/consumerprotectionlaw/002',
    pathPrefix: '/consumerprotectionlaw/'
  },
  computer: {
    startUrl: 'https://www.drthawip.com/computerlaw/002',
    pathPrefix: '/computerlaw/'
  }
};

const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'th-TH,th;q=0.9,en;q=0.8'
};

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchWithRetry(url, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(12000) });
      if (res.ok) return await res.text();
      if (res.status === 429 || res.status >= 500) {
        await sleep(800 * (i + 1));
        continue;
      }
      throw new Error(`HTTP ${res.status} for ${url}`);
    } catch (err) {
      if (i === retries - 1) throw err;
      await sleep(800 * (i + 1));
    }
  }
}

async function getPageHtml(code, url) {
  const slug = url.split('/').filter(Boolean).pop() || 'index';
  const safeSlug = slug.replace(/[^a-zA-Z0-9_-]/g, '_');
  const cacheFile = path.join(RAW_CACHE_DIR, code, `${safeSlug}.html`);
  await fs.mkdir(path.dirname(cacheFile), { recursive: true });

  try {
    return await fs.readFile(cacheFile, 'utf8');
  } catch {
    await sleep(120);
    const html = await fetchWithRetry(url);
    await fs.writeFile(cacheFile, html, 'utf8');
    return html;
  }
}

function parseSectionSortKey(sec) {
  const norm = thaiToArabic(sec);
  const m = norm.match(/^(\d+)(?:\/(\d+))?(.*)$/);
  if (!m) return [999999, 0, norm];
  return [parseInt(m[1], 10), m[2] ? parseInt(m[2], 10) : 0, (m[3] || '').trim()];
}

function compareSections(a, b) {
  const ka = parseSectionSortKey(a.section);
  const kb = parseSectionSortKey(b.section);
  if (ka[0] !== kb[0]) return ka[0] - kb[0];
  if (ka[1] !== kb[1]) return ka[1] - kb[1];
  return ka[2].localeCompare(kb[2], 'th');
}

function extractRelatedSections(code, selfSec, text) {
  const norm = thaiToArabic(text);
  const rel = new Set();
  for (const m of norm.matchAll(/มาตรา\s*([0-9]{1,4}(?:\/[0-9]+)?)/g)) {
    if (m[1] !== selfSec) rel.add(`${code}-${m[1]}`);
  }
  return [...rel].slice(0, 12);
}

function parseSectionsFromPage(code, url, html) {
  const $ = cheerio.load(html);

  const nextLinks = [];
  const nextHref = $('link[rel="next"]').attr('href') || '';
  if (nextHref) nextLinks.push(nextHref);

  $('.book-navigation a, .field-name-body a, .field-item a').each((_, el) => {
    const href = $(el).attr('href');
    if (href) nextLinks.push(href);
  });
  let chapterTitle = normalizeThaiText($('h1#page-title').text());
  if (!chapterTitle) {
    chapterTitle = normalizeThaiText($('title').text().replace(/\|\s*สถาบันนิติธรรมาลัย.*$/, ''));
  }

  const bodyEl = $('.field-name-body .field-item.even').first().length
    ? $('.field-name-body .field-item.even').first()
    : $('.field-item.even').first();

  if (!bodyEl.length) return { nextLinks, sections: [] };

  // Strip superscript footnote numbers (e.g. มาตรา ๒๒๔^๒) so section numbers don't fuse
  bodyEl.find('sup').remove();

  // Preserve line breaks across paragraphs and <br>
  bodyEl.find('br').replaceWith('\n');
  bodyEl.find('p, div, li, h2, h3, h4').each((_, el) => {
    $(el).append('\n');
  });

  const rawText = normalizeThaiText(bodyEl.text());
  const headerRe =
    /(?:^|\n)\s*มาตรา\s*([0-9๐-๙]+(?:\/[0-9๐-๙]+)?(?:\s*(?:ทวิ|ตรี|จัตวา|เบญจ|ฉ|สัตต|อัฏฐ|นว|ทศ))?)\s+/g;

  const matches = [...rawText.matchAll(headerRe)];
  const sections = [];

  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    const startIdx = m.index + (m[0].startsWith('\n') ? 1 : 0);
    const endIdx = i + 1 < matches.length ? matches[i + 1].index : rawText.length;
    const secText = normalizeThaiText(rawText.slice(startIdx, endIdx));
    const secArabic = thaiToArabic(m[1]).replace(/\s+/g, ' ').trim();
    const n = parseInt(secArabic, 10);

    if (!secText || Number.isNaN(n)) continue;

    const hierarchy = getFallbackHierarchy(code, n);
    if (chapterTitle && !/สารบัญ/.test(chapterTitle) && !hierarchy.includes(chapterTitle)) {
      hierarchy.push(chapterTitle);
    }

    sections.push({
      id: `${code}-${secArabic}`,
      code,
      section: secArabic,
      sectionThai: arabicToThai(secArabic),
      name: `มาตรา ${secArabic}`,
      url,
      text: secText,
      hierarchy,
      ruCourses: getRUCoursesForSection(code, n),
      isRepealed: /(?:\(ยกเลิก\)|ให้ยกเลิก|ยกเลิกโดย)/.test(secText) && secText.length < 220,
      relatedSections: extractRelatedSections(code, secArabic, secText)
    });
  }

  return { nextLinks, sections };
}

async function scrapeCode(code) {
  const cfg = DRTHAWIP_BOOKS[code];
  if (!cfg) throw new Error(`Unknown code: ${code}`);

  const visited = new Set();
  const queue = [cfg.startUrl];
  const queued = new Set([cfg.startUrl]);
  const sectionMap = new Map();
  let pages = 0;
  let errors = 0;

  console.log(`\nCrawling ${code} starting at ${cfg.startUrl}...`);

  while (queue.length > 0 && pages < 500) {
    const currentUrl = queue.shift();
    if (visited.has(currentUrl)) continue;
    visited.add(currentUrl);
    pages++;

    try {
      const html = await getPageHtml(code, currentUrl);
      const { nextLinks, sections } = parseSectionsFromPage(code, currentUrl, html);

      for (const sec of sections) {
        const existing = sectionMap.get(sec.id);
        if (!existing || sec.text.length > existing.text.length) {
          sectionMap.set(sec.id, sec);
        }
      }

      if (pages % 25 === 0) {
        console.log(`  ${code}: ${pages} pages crawled (queue: ${queue.length}), ${sectionMap.size} sections...`);
      }

      for (const rawHref of nextLinks) {
        if (!rawHref) continue;
        let abs = rawHref.startsWith('http')
          ? rawHref
          : `https://www.drthawip.com${rawHref.startsWith('/') ? '' : '/'}${rawHref}`;
        abs = abs.replace(/^http:\/\//, 'https://').split('#')[0].split('?')[0];
        if (abs.includes(cfg.pathPrefix) && !visited.has(abs) && !queued.has(abs)) {
          queued.add(abs);
          queue.push(abs);
        }
      }
    } catch (err) {
      errors++;
      console.warn(`  Error on ${currentUrl}: ${err.message}`);
    }
  }

  const list = [...sectionMap.values()].sort(compareSections);
  console.log(`  ${code} DONE: ${pages} pages, ${list.length} unique sections, ${errors} errors.`);
  return { list, errors };
}

async function main() {
  const arg = process.argv.find((a) => a.startsWith('--codes='));
  const targetCodes = arg
    ? arg.replace('--codes=', '').split(',').map((s) => s.trim()).filter(Boolean)
    : ['ccc', 'pc', 'cpc', 'ccp', 'constitution', 'court', 'district', 'bankruptcy', 'labor', 'consumer', 'computer'];

  await fs.mkdir(LAWS_OUT_DIR, { recursive: true });

  const catalog = {
    generatedAt: new Date().toISOString(),
    codes: []
  };

  for (const code of targetCodes) {
    const { list, errors } = await scrapeCode(code);
    const meta = CODE_META[code] || { code, shortName: code.toUpperCase(), name: code, english: code };
    const outObj = {
      ...meta,
      totalSections: list.length,
      errorCount: errors,
      sections: list
    };
    await fs.writeFile(path.join(LAWS_OUT_DIR, `${code}.json`), JSON.stringify(outObj, null, 2), 'utf8');
    catalog.codes.push({
      ...meta,
      totalSections: list.length,
      errorCount: errors
    });
  }

  await fs.writeFile(path.join(LAWS_OUT_DIR, 'catalog.json'), JSON.stringify(catalog, null, 2), 'utf8');
  console.log('\n=== SCRAPE COMPLETE ===');
  console.log(catalog.codes);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
