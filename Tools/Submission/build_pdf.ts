// Builds the Project Narrative PDF from docs/submission/narrative.md and checks it against the Challenge's rules
// (docs/submission-checklist.md, "What gets submitted" and section 5):
//
//   node Tools/Submission/build_pdf.ts [--final] [--in FILE] [--out FILE]      (npm run submission:pdf)
//
// The Markdown is rendered by Tools/Submission/narrative.ts into one HTML page (Letter, 1-inch margins, Archivo from
// node_modules, the images from docs/submission/), printed by Playwright's Chromium with page.pdf(), and checked:
// at most 11 pages (a title page and 10); the six sections present, in order, each opening with its heading; the title
// page alone on page 1 and the Summary alone on page 2 (its one-page cap); every rendered text node at 12 pt or more,
// measured from the computed styles before printing; nothing wider than the text block; the file under 30 MB; the
// title page's title, name with the school, subject and video line; no request leaving the machine. The open [[...]]
// placeholders are counted by kind; they fail the build only with --final. Exit 0 when every check passes, 1 when
// one fails, 2 on bad arguments. The PDF goes to Temp/submission/narrative.pdf (Temp is git-ignored), with the
// printed HTML beside it for a browser preview.
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import { CHALLENGE, TITLE_PAGE, placeholderKinds, placeholders, renderNarrative } from './narrative.ts';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const FONT_DIR = resolve(ROOT, 'node_modules/@fontsource-variable/archivo/files');
/** CSS pixels per inch and per point: the print layout is 96 px to the inch, so 12 pt is 16 px. */
const PX_PER_IN = 96;
const PX_PER_PT = PX_PER_IN / 72;
/** The text block: Letter less the 1-inch margins. */
const BLOCK = { width: 6.5, height: 9 };
/** A heading whose PDF destination sits this close to the block's top (in points from the page's bottom) opens its page. */
const TOP_OF_BLOCK_PT = (11 - 1) * 72;
/** An inline box's border may round past the block's edge by a pixel or two; real overflow (a URL, a table) is far more. */
const OVERFLOW_SLACK_PX = 2;

interface Options {
  final: boolean;
  input: string;
  output: string;
}

function parseArgs(argv: readonly string[]): Options {
  const o: Options = { final: false, input: resolve(ROOT, 'docs/submission/narrative.md'), output: resolve(ROOT, 'Temp/submission/narrative.pdf') };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--final') o.final = true;
    else if (a === '--in' && argv[i + 1] !== undefined) o.input = resolve(argv[++i] as string);
    else if (a === '--out' && argv[i + 1] !== undefined) o.output = resolve(argv[++i] as string);
    else if (a === '--help') {
      console.log('Usage: node Tools/Submission/build_pdf.ts [--final] [--in narrative.md] [--out narrative.pdf]');
      process.exit(0);
    } else {
      console.error(`build_pdf: unknown argument ${a}`);
      process.exit(2);
    }
  }
  return o;
}

/** The print sheet: the product's navy, amber and steel; Archivo for everything, condensed and heavy for headings. */
function css(): string {
  const font = (file: string): string => pathToFileURL(resolve(FONT_DIR, file)).href;
  return `
@font-face { font-family: 'Archivo'; font-style: normal; font-weight: 100 900; font-stretch: 62% 125%;
  src: url('${font('archivo-latin-standard-normal.woff2')}') format('woff2-variations'); }
@font-face { font-family: 'Archivo'; font-style: italic; font-weight: 100 900; font-stretch: 62% 125%;
  src: url('${font('archivo-latin-standard-italic.woff2')}') format('woff2-variations'); }
@page { size: 8.5in 11in; margin: 1in; }
:root { --navy: #13212f; --ink: #13212f; --ink-2: #3f4c59; --amber: #f4a51c; --amber-ink: #8a5600;
  --amber-wash: #fff3da; --line: #d3dae0; --steel: #e9edf0; }
html { font-size: 12pt; }
body { margin: 0; background: #fff; color: var(--ink); font-family: 'Archivo', sans-serif; font-size: 12pt;
  line-height: 1.25; font-kerning: normal; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
main { width: ${BLOCK.width}in; }
h1, h2, h3, h4 { color: var(--navy); line-height: 1.15; break-after: avoid; page-break-after: avoid; }
h2 { font-size: 21pt; font-weight: 800; font-stretch: 74%; letter-spacing: 0.005em; margin: 14pt 0 6pt;
  padding-bottom: 3pt; border-bottom: 3px solid var(--amber); }
.part > h2:first-child { margin-top: 0; }
.part + .part { margin-top: 12pt; }
h3 { font-size: 14pt; font-weight: 700; margin: 9pt 0 2pt; }
h4 { font-size: 12pt; font-weight: 700; margin: 8pt 0 2pt; }
p { margin: 0 0 5pt; orphans: 3; widows: 3; }
ul, ol { margin: 0 0 5pt; padding-left: 15pt; }
li { margin: 0 0 2pt; orphans: 2; widows: 2; break-inside: avoid; }
/* A line that introduces a list stays with the list. */
p:has(+ ul), p:has(+ ol) { break-after: avoid; page-break-after: avoid; }
li::marker { color: var(--amber-ink); }
strong { font-weight: 700; }
em { font-style: italic; }
a { color: var(--navy); text-decoration: underline; text-decoration-color: var(--amber); text-decoration-thickness: 1.5px;
  text-underline-offset: 2px; overflow-wrap: anywhere; }
code { font-family: 'Archivo', sans-serif; font-size: 12pt; font-weight: 600; background: var(--steel); padding: 0 2pt;
  border-radius: 2pt; overflow-wrap: anywhere; }
mark.open { background: var(--amber-wash); color: var(--amber-ink); font-weight: 600; border: 1px dashed var(--amber-ink);
  border-radius: 3px; padding: 0 2pt; -webkit-box-decoration-break: clone; box-decoration-break: clone; }
table { width: 100%; border-collapse: collapse; margin: 4pt 0 8pt; font-size: 12pt; line-height: 1.25; }
th, td { text-align: left; vertical-align: top; padding: 3pt 8pt 3pt 0; border-bottom: 1px solid var(--line); }
th { font-weight: 700; border-bottom: 1.5px solid var(--navy); }
tr { break-inside: avoid; }
figure { width: 5.6in; margin: 7pt auto 8pt; break-inside: avoid; page-break-inside: avoid; }
figure img { display: block; box-sizing: border-box; width: 100%; height: auto; border: 1px solid var(--line); }
figure.row { width: 6in; }
figure.row .imgs { display: flex; gap: 10pt; align-items: flex-start; }
figure.row img { min-width: 0; }
figcaption { font-size: 12pt; line-height: 1.3; color: var(--ink-2); margin-top: 4pt; }
blockquote { margin: 6pt 0 8pt; padding: 1pt 0 1pt 12pt; border-left: 3px solid var(--amber); }
blockquote p:last-child { margin-bottom: 0; }
.page-break { break-after: page; page-break-after: always; }
.title-page { break-after: page; page-break-after: always; }
.summary { break-after: page; page-break-after: always; }
.band { background: var(--navy); color: #fff; padding: 30pt 26pt 26pt; border-bottom: 5px solid var(--amber); }
.band h1 { color: #fff; margin: 0; font-size: 50pt; line-height: 1; font-weight: 850; font-stretch: 72%;
  text-transform: uppercase; letter-spacing: 0.01em; }
.band h1 .accent { color: var(--amber); }
.band .lead { margin: 12pt 0 0; font-size: 16pt; line-height: 1.3; color: #fff; }
.details { padding: 22pt 2pt 0; }
.details p { margin: 0 0 7pt; }
.details p:first-child { font-size: 17pt; line-height: 1.25; margin-bottom: 4pt; }
.details figure { width: auto; margin: 18pt 0 0; }
/* The title page's picture is the yard alone, cut from the full screen shot by the print sheet (Chromium's
   object-view-box), so the file stays the shot as taken. */
.details figure img { height: 3.5in; object-fit: cover; object-view-box: inset(13% 1% 25% 41%); object-position: 50% 20%; }
`;
}

function page(md: string, base: string): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<base href="${base}">
<title>${TITLE_PAGE.title}: Project Narrative</title>
<style>${css()}</style>
<script>
// A row of pictures shares one height: each grows in proportion to its width over its height.
addEventListener('load', () => {
  for (const img of document.querySelectorAll('figure.row img')) img.style.flex = (img.naturalWidth / img.naturalHeight) + ' 1 0';
  document.documentElement.dataset.ready = '1';
});
</script>
</head><body><main>
${renderNarrative(md)}
</main></body></html>
`;
}

// ---------- The PDF's own structure (no dependency: Chromium writes plain objects, no object streams) ----------

interface PdfFacts {
  pages: number;
  /** Each outline entry: its title and the 1-based page its destination opens, and the destination's height. */
  outline: { title: string; page: number; top: number }[];
  objectStreams: boolean;
}

function decodePdfString(raw: string): string {
  if (raw.startsWith('<')) {
    const hex = raw.slice(1, -1).replace(/\s+/g, '');
    const bytes = Buffer.from(hex, 'hex');
    if (bytes[0] === 0xfe && bytes[1] === 0xff) {
      let s = '';
      for (let i = 2; i + 1 < bytes.length; i += 2) s += String.fromCharCode(((bytes[i] as number) << 8) | (bytes[i + 1] as number));
      return s;
    }
    return bytes.toString('latin1');
  }
  return raw
    .slice(1, -1)
    .replace(/\\([0-7]{1,3})/g, (_m, o: string) => String.fromCharCode(parseInt(o, 8)))
    .replace(/\\(.)/g, '$1');
}

function readPdf(buf: Buffer): PdfFacts {
  const text = buf.toString('latin1');
  const objects = new Map<number, string>();
  for (const m of text.matchAll(/(\d+) 0 obj\b([\s\S]*?)\bendobj\b/g)) {
    const body = m[2] as string;
    const streamAt = body.indexOf('stream');
    objects.set(Number(m[1]), streamAt >= 0 ? body.slice(0, streamAt) : body);
  }
  const kids = (dict: string): number[] => [...(/\/Kids\s*\[([^\]]*)\]/.exec(dict)?.[1] ?? '').matchAll(/(\d+) 0 R/g)].map((k) => Number(k[1]));
  const isPages = (dict: string): boolean => /\/Type\s*\/Pages\b/.test(dict);
  const root = [...objects.entries()].find(([, d]) => isPages(d) && !/\/Parent\b/.test(d));
  const order: number[] = [];
  const walk = (num: number): void => {
    const dict = objects.get(num) ?? '';
    if (isPages(dict)) for (const k of kids(dict)) walk(k);
    else order.push(num);
  };
  if (root) walk(root[0]);
  const outline: PdfFacts['outline'] = [];
  for (const dict of objects.values()) {
    const title = /\/Title\s*(\((?:\\.|[^\\)])*\)|<[0-9A-Fa-f\s]*>)/.exec(dict);
    const dest = /\/Dest\s*\[\s*(\d+) 0 R\s*\/XYZ\s+([-\d.]+)\s+([-\d.]+)/.exec(dict);
    if (title && dest) outline.push({ title: decodePdfString(title[1] as string), page: order.indexOf(Number(dest[1])) + 1, top: Number(dest[3]) });
  }
  outline.sort((a, b) => a.page - b.page || b.top - a.top);
  const pageObjects = [...objects.values()].filter((d) => /\/Type\s*\/Page\b(?!s)/.test(d)).length;
  return { pages: order.length === pageObjects ? order.length : -1, outline, objectStreams: /\/Type\s*\/ObjStm\b/.test(text) };
}

// ---------- The checks ----------

interface Check {
  name: string;
  ok: boolean;
  detail: string;
}

interface Measured {
  fontsLoaded: number;
  textNodes: number;
  minFontPx: number;
  small: string[];
  overflow: string[];
  images: { src: string; ok: boolean }[];
  sections: string[];
  titlePageHeightIn: number;
  summaryHeightIn: number;
  titleText: string;
  titleLines: string[];
}

async function main(): Promise<void> {
  const o = parseArgs(process.argv.slice(2));
  const md = readFileSync(o.input, 'utf8');
  const html = page(md, pathToFileURL(dirname(o.input) + '/').href);
  mkdirSync(dirname(o.output), { recursive: true });
  const htmlPath = o.output.replace(/\.pdf$/, '') + '.html';
  writeFileSync(htmlPath, html);

  const blocked: string[] = [];
  const browser = await chromium.launch();
  let measured: Measured;
  let pdf: Buffer;
  try {
    const context = await browser.newContext({ viewport: { width: 8.5 * PX_PER_IN, height: 11 * PX_PER_IN }, offline: true });
    const tab = await context.newPage();
    // Nothing leaves the machine: only the page, its fonts and its images, all file: URLs, are let through.
    await tab.route('**/*', (route) => {
      const url = route.request().url();
      if (url.startsWith('file:') || url.startsWith('data:')) return route.continue();
      blocked.push(url);
      return route.abort();
    });
    await tab.emulateMedia({ media: 'print' });
    await tab.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' });
    await tab.waitForFunction(() => document.documentElement.dataset.ready === '1');
    measured = await tab.evaluate(async (args): Promise<Measured> => {
      await document.fonts.ready;
      const fontsLoaded = [...document.fonts].filter((f) => f.family.replace(/["']/g, '') === 'Archivo' && f.status === 'loaded').length;
      const images = [...document.images].map((img) => ({ src: img.getAttribute('src') ?? '', ok: img.complete && img.naturalWidth > 0 }));
      // Every rendered text node's computed size (a text node takes its parent element's).
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let textNodes = 0;
      let minFontPx = Infinity;
      const small: string[] = [];
      for (let n = walker.nextNode(); n !== null; n = walker.nextNode()) {
        const text = n.textContent ?? '';
        const el = n.parentElement;
        if (text.trim() === '' || el === null || !el.checkVisibility()) continue;
        const px = parseFloat(getComputedStyle(el).fontSize);
        textNodes += 1;
        if (px < minFontPx) minFontPx = px;
        if (px < args.minPx - 0.001) small.push(`${(px / args.pxPerPt).toFixed(1)} pt: "${text.trim().slice(0, 50)}"`);
      }
      // Nothing may stick out of the text block.
      const main = document.querySelector('main') as HTMLElement;
      const right = main.getBoundingClientRect().right;
      const overflow: string[] = [];
      for (const el of main.querySelectorAll('*')) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.right > right + args.slackPx) overflow.push(`<${el.tagName.toLowerCase()}> ${(el.textContent ?? '').trim().slice(0, 50)} (${((r.right - right) / 96).toFixed(2)} in over)`);
      }
      const titlePage = document.querySelector('.title-page') as HTMLElement | null;
      const summary = document.querySelector('.summary') as HTMLElement | null;
      return {
        fontsLoaded,
        textNodes,
        minFontPx,
        small,
        overflow,
        images,
        sections: [...document.querySelectorAll('section.part')].map((s) => {
          const first = s.firstElementChild;
          // A section counts only when it opens with its heading.
          return first?.tagName === 'H2' ? (first.textContent ?? '').trim() : `(no heading) ${s.getAttribute('data-section') ?? ''}`;
        }),
        titlePageHeightIn: titlePage ? titlePage.getBoundingClientRect().height / 96 : 0,
        summaryHeightIn: summary ? summary.getBoundingClientRect().height / 96 : 0,
        titleText: titlePage?.querySelector('h1')?.textContent?.trim() ?? '',
        titleLines: titlePage ? [...titlePage.querySelectorAll('p, li')].map((p) => (p.textContent ?? '').replace(/\s+/g, ' ').trim()) : [],
      };
    }, { minPx: CHALLENGE.minFontPt * PX_PER_PT, pxPerPt: PX_PER_PT, slackPx: OVERFLOW_SLACK_PX });
    pdf = await tab.pdf({ preferCSSPageSize: true, printBackground: true, outline: true, tagged: true });
  } finally {
    await browser.close();
  }
  writeFileSync(o.output, pdf);
  const bytes = statSync(o.output).size;
  const facts = readPdf(pdf);

  // ---------- Judge ----------
  const checks: Check[] = [];
  const add = (name: string, ok: boolean, detail: string): void => {
    checks.push({ name, ok, detail });
  };
  const required: readonly string[] = CHALLENGE.sections;

  add('pages', facts.pages > 0 && facts.pages <= CHALLENGE.maxPages, facts.pages > 0 ? `${facts.pages} of ${CHALLENGE.maxPages} allowed (a title page and 10)` : `could not count the pages${facts.objectStreams ? ' (this Chromium packs objects into streams; the reader needs updating)' : ''}`);
  add('size', bytes < CHALLENGE.maxBytes, `${(bytes / 1_000_000).toFixed(2)} MB (under ${CHALLENGE.maxBytes / 1_000_000} MB)`);

  const inOrder = measured.sections.length === required.length && measured.sections.every((s, k) => s === required[k]);
  add('sections', inOrder, inOrder ? 'all six, in the required order, each opening with its heading' : `found: ${measured.sections.join(' / ') || 'none'}`);

  // Where each section opens in the PDF, from the outline Chromium writes for the headings.
  const starts = required.map((title) => facts.outline.find((e) => e.title === title) ?? null);
  const pagesOk = starts.every((s, k) => s !== null && (k === 0 || s.page >= (starts[k - 1]?.page ?? 0)));
  // The outline carries the heading as printed, so the title page's upper-case title is matched without case.
  const titleEntry = facts.outline.find((e) => e.title.toLowerCase() === TITLE_PAGE.title.toLowerCase());
  const spans = required.map((title, k) => {
    const s = starts[k];
    if (!s) return `${title} ?`;
    const next = starts[k + 1];
    const end = next ? (next.top >= TOP_OF_BLOCK_PT - 30 ? next.page - 1 : next.page) : facts.pages;
    return `${title} p${s.page}${end > s.page ? `-${end}` : ''}`;
  });
  add('section pages', pagesOk, spans.join(' · '));

  const summaryStart = starts[0]?.page ?? 0;
  const approachStart = starts[1]?.page ?? 0;
  add('title page', titleEntry?.page === 1 && summaryStart === 2, `alone on page 1 (${measured.titlePageHeightIn.toFixed(1)} of ${BLOCK.height} in used)`);
  add('summary', summaryStart === 2 && approachStart === 3, `one page, page 2 (${measured.summaryHeightIn.toFixed(1)} of ${BLOCK.height} in used)`);

  const lines = measured.titleLines;
  const hasTitle = measured.titleText.toLowerCase() === TITLE_PAGE.title.toLowerCase();
  const nameLine = lines.some((l) => l.includes(TITLE_PAGE.name) && l.includes(TITLE_PAGE.school));
  const subject = lines.some((l) => l.includes(TITLE_PAGE.subject));
  const video = lines.some((l) => l.startsWith(TITLE_PAGE.videoLine) && (/https?:\/\//.test(l) || /\[\[[^\]]+\]\]/.test(l)));
  const missing = [hasTitle ? '' : 'the title', nameLine ? '' : 'the name with the school', subject ? '' : 'the subject', video ? '' : 'a video-link line'].filter(Boolean);
  add('title page fields', missing.length === 0, missing.length === 0 ? 'the title, the name with the school, the subject, the video line' : `missing: ${missing.join(', ')}`);

  const minPt = measured.minFontPx / PX_PER_PT;
  add('type size', measured.small.length === 0 && measured.textNodes > 0, `smallest text ${minPt.toFixed(1)} pt over ${measured.textNodes} text nodes` + (measured.small.length ? `; under ${CHALLENGE.minFontPt} pt: ${measured.small.slice(0, 5).join('; ')}` : ''));
  add('font', measured.fontsLoaded > 0, measured.fontsLoaded > 0 ? 'Archivo, bundled, embedded' : 'Archivo did not load: the PDF would print in a fallback face');
  const brokenImages = measured.images.filter((im) => !im.ok);
  add('images', brokenImages.length === 0, `${measured.images.length} loaded` + (brokenImages.length ? `; broken: ${brokenImages.map((im) => im.src).join(', ')}` : ''));
  add('overflow', measured.overflow.length === 0, measured.overflow.length === 0 ? 'nothing wider than the 6.5 in text block' : measured.overflow.slice(0, 5).join('; '));
  add('network', blocked.length === 0, blocked.length === 0 ? 'no request left the machine' : `blocked: ${blocked.join(', ')}`);

  const open = placeholders(md);
  const kinds = [...placeholderKinds(open)].map(([k, n]) => `${k} ${n}`).join(', ');
  add('placeholders', !o.final || open.length === 0, `${open.length} open${open.length ? ` (${kinds})` : ''}${o.final ? '' : '; a count until --final'}`);

  console.log(`Project Narrative: ${o.output.replace(ROOT, '')}`);
  for (const c of checks) console.log(`  ${c.ok ? 'ok  ' : 'FAIL'}  ${c.name.padEnd(17)} ${c.detail}`);
  console.log(`  preview: ${htmlPath.replace(ROOT, '')}`);
  const failed = checks.filter((c) => !c.ok);
  if (failed.length > 0) {
    console.log(`${failed.length} check${failed.length === 1 ? '' : 's'} failed: ${failed.map((c) => c.name).join(', ')}`);
    process.exit(1);
  }
  console.log(o.final ? 'All checks pass: final.' : 'All checks pass (draft: placeholders are counted, not failed).');
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
