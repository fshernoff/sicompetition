// The Project Narrative's model: the Challenge's rules for the PDF (docs/submission-checklist.md, "What gets
// submitted", verified Oct 28, 2026), the narrative's parts (a title page, then the six required sections), and a
// Markdown-subset renderer of our own: headings, paragraphs, lists, bold and italic, links and bare URLs, code spans,
// images (a figure with its caption; images on consecutive lines share one figure, side by side), pipe tables, block quotes, a \pagebreak line and the [[...]] placeholders,
// which render highlighted so the open items show. HTML comments are the source notes beside each number: they are
// stripped and never print. No raw HTML passes through: everything else is escaped.
//
// Node 24 native TypeScript (erasable syntax only); read by Tools/Submission/build_pdf.ts and
// tests/submission/narrative.test.ts.

/** The rules the PDF is checked against. */
export const CHALLENGE = {
  /** "no more than 10 pages PLUS a title page (11 pages total)" */
  maxPages: 11,
  /** "12-point or larger" */
  minFontPt: 12,
  /** "30 MB at most": the stricter reading, 30,000,000 bytes. */
  maxBytes: 30_000_000,
  /** The sections, in the required order. Only the Summary has a page cap: "one page maximum". */
  sections: ['Summary', 'The Approach', 'Safety', 'Learning Achievements', 'Next Steps', 'References and Acknowledgements'],
} as const;

/** What the title page must carry: the title; the educator with the school; the subject; the video link. */
export const TITLE_PAGE = {
  title: 'Reward the Pack',
  name: 'Fredric Shernoff',
  school: 'Jupiter High School',
  subject: 'AP Business with Personal Finance',
  /** A line that starts with this word carries the video link (or its placeholder until the video is up). */
  videoLine: 'Video',
  game: 'https://fshernoff.github.io/sicompetition/',
  repo: 'https://github.com/fshernoff/sicompetition',
} as const;

export interface Part {
  title: string;
  /** The section's Markdown after its heading line, comments stripped. */
  markdown: string;
}

export interface Narrative {
  /** The H1. */
  title: string;
  /** The Markdown between the H1 and the first H2, comments stripped. */
  titlePage: string;
  /** One per H2, in order. */
  sections: Part[];
}

/** The source notes (`<!-- ... -->`, one line or many) removed. */
export function stripComments(md: string): string {
  return md.replace(/<!--[\s\S]*?-->/g, '');
}

/** The title (the first `# ` line), the title page (up to the first `## `) and the sections (one per `## `). */
export function splitNarrative(md: string): Narrative {
  const lines = stripComments(md).replace(/\r\n?/g, '\n').split('\n');
  let title = '';
  const titlePage: string[] = [];
  const sections: Part[] = [];
  let current: { title: string; lines: string[] } | null = null;
  for (const line of lines) {
    const h1 = /^#\s+(.+?)\s*$/.exec(line);
    const h2 = /^##\s+(.+?)\s*$/.exec(line);
    if (h2) {
      if (current) sections.push({ title: current.title, markdown: current.lines.join('\n').trim() });
      current = { title: h2[1] as string, lines: [] };
    } else if (h1 && title === '' && current === null) {
      title = h1[1] as string;
    } else if (current) {
      current.lines.push(line);
    } else if (title !== '') {
      titlePage.push(line);
    }
  }
  if (current) sections.push({ title: current.title, markdown: current.lines.join('\n').trim() });
  return { title, titlePage: titlePage.join('\n').trim(), sections };
}

const PLACEHOLDER = /\[\[([^\]]+?)\]\]/g;

/** Every open `[[...]]` outside the comments, in order, without the brackets. */
export function placeholders(md: string): string[] {
  return [...stripComments(md).matchAll(PLACEHOLDER)].map((m) => (m[1] as string).trim());
}

/** A placeholder's kind: its text up to the first colon or comma ("FRED", "EVIDENCE", "VIDEO URL"). */
export function placeholderKind(text: string): string {
  return (text.split(/[:,]/)[0] as string).trim();
}

/** The count of each kind, in the order each kind first appears. */
export function placeholderKinds(list: readonly string[]): Map<string, number> {
  const kinds = new Map<string, number>();
  for (const p of list) {
    const k = placeholderKind(p);
    kinds.set(k, (kinds.get(k) ?? 0) + 1);
  }
  return kinds;
}

export function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** A heading's id: lower case, every run of other characters one hyphen. */
export function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/\[\[|\]\]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// A bare URL ends before a space, a bracket or a quote, and never on trailing punctuation.
const BARE_URL = /https?:\/\/[^\s<>()[\]"]*[^\s<>()[\]".,;:!?']/g;

/**
 * One line of inline Markdown to HTML. Placeholders, code spans, links and bare URLs are set aside first (so a URL's
 * underscores or a placeholder's brackets are never read as emphasis or link syntax), the rest is escaped, then
 * **bold** and *italic* are applied and the set-aside pieces put back.
 */
export function renderInline(text: string, autolink = true): string {
  const kept: string[] = [];
  const keep = (html: string): string => `\uE000${kept.push(html) - 1}\uE001`;
  let s = text;
  s = s.replace(PLACEHOLDER, (_m, p: string) => keep(`<mark class="open">[[${escapeHtml(p)}]]</mark>`));
  s = s.replace(/`([^`]+)`/g, (_m, c: string) => keep(`<code>${escapeHtml(c)}</code>`));
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, t: string, u: string) => keep(`<a href="${escapeHtml(u)}">${renderInline(t, false)}</a>`));
  if (autolink) s = s.replace(BARE_URL, (u) => keep(`<a href="${escapeHtml(u)}">${escapeHtml(u)}</a>`));
  s = escapeHtml(s);
  s = s.replace(/\*\*([^*]+?)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*\w])\*([^*\s](?:[^*]*?[^*\s])?)\*(?![*\w])/g, '$1<em>$2</em>');
  // Restore until none is left (a kept piece never holds another's marker, but the loop costs nothing).
  while (/\uE000\d+\uE001/.test(s)) s = s.replace(/\uE000(\d+)\uE001/g, (_m, n: string) => kept[Number(n)] ?? '');
  return s;
}

const IMAGE_LINE = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)\s*$/;
const TABLE_SEPARATOR = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/;
const LIST_ITEM = /^\s*(?:[-*]|\d+\.)\s+/;
const ORDERED_ITEM = /^\s*\d+\.\s+/;

function isBlockStart(line: string, next: string | undefined): boolean {
  return (
    /^#{1,4}\s/.test(line) ||
    LIST_ITEM.test(line) ||
    /^>/.test(line) ||
    IMAGE_LINE.test(line) ||
    /^\\pagebreak\s*$/.test(line) ||
    (/^\s*\|/.test(line) && next !== undefined && TABLE_SEPARATOR.test(next))
  );
}

function tableCells(row: string): string[] {
  return row
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}

/** Block Markdown (comments already stripped or not: they are stripped here too) to HTML. */
export function renderMarkdown(md: string): string {
  const lines = stripComments(md).replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i] as string;
    if (/^\s*$/.test(line)) {
      i++;
      continue;
    }
    const heading = /^(#{1,4})\s+(.+?)\s*$/.exec(line);
    if (heading) {
      const level = (heading[1] as string).length;
      const text = heading[2] as string;
      out.push(`<h${level} id="${slug(text)}">${renderInline(text)}</h${level}>`);
      i++;
      continue;
    }
    if (/^\\pagebreak\s*$/.test(line)) {
      out.push('<div class="page-break"></div>');
      i++;
      continue;
    }
    if (IMAGE_LINE.test(line)) {
      // One image is a figure; images on consecutive lines are one figure, side by side (the print sheet gives them
      // one height). The caption is the first title given.
      const images: RegExpExecArray[] = [];
      while (i < lines.length && IMAGE_LINE.test(lines[i] as string)) images.push(IMAGE_LINE.exec(lines[i++] as string) as RegExpExecArray);
      const cap = images.map((m) => m[3]).find((c) => c !== undefined && c !== '') ?? '';
      const imgs = images.map(([, alt, src]) => `<img src="${escapeHtml(src as string)}" alt="${escapeHtml(alt as string)}">`).join('');
      out.push(
        (images.length > 1 ? `<figure class="row"><div class="imgs">${imgs}</div>` : `<figure>${imgs}`) +
          (cap ? `<figcaption>${renderInline(cap)}</figcaption>` : '') +
          '</figure>',
      );
      continue;
    }
    if (/^\s*\|/.test(line) && TABLE_SEPARATOR.test(lines[i + 1] ?? '')) {
      const head = tableCells(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && /^\s*\|/.test(lines[i] as string)) rows.push(tableCells(lines[i++] as string));
      out.push(
        '<table><thead><tr>' +
          head.map((c) => `<th>${renderInline(c)}</th>`).join('') +
          '</tr></thead><tbody>' +
          rows.map((r) => '<tr>' + head.map((_h, k) => `<td>${renderInline(r[k] ?? '')}</td>`).join('') + '</tr>').join('') +
          '</tbody></table>',
      );
      continue;
    }
    if (/^>/.test(line)) {
      const inner: string[] = [];
      while (i < lines.length && /^>/.test(lines[i] as string)) inner.push((lines[i++] as string).replace(/^>\s?/, ''));
      out.push(`<blockquote>${renderMarkdown(inner.join('\n'))}</blockquote>`);
      continue;
    }
    if (LIST_ITEM.test(line)) {
      const ordered = ORDERED_ITEM.test(line);
      const items: string[] = [];
      while (i < lines.length) {
        const l = lines[i] as string;
        if (LIST_ITEM.test(l) && ORDERED_ITEM.test(l) === ordered) {
          items.push(l.replace(LIST_ITEM, ''));
          i++;
        } else if (/^\s*$/.test(l)) {
          // A blank line ends the list unless another item of the same kind follows it.
          const next = lines[i + 1];
          if (next !== undefined && LIST_ITEM.test(next) && ORDERED_ITEM.test(next) === ordered) i++;
          else break;
        } else if (!isBlockStart(l, lines[i + 1]) && items.length > 0) {
          items[items.length - 1] += ' ' + l.trim();
          i++;
        } else break;
      }
      const tag = ordered ? 'ol' : 'ul';
      out.push(`<${tag}>` + items.map((t) => `<li>${renderInline(t.trim())}</li>`).join('') + `</${tag}>`);
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && !/^\s*$/.test(lines[i] as string) && !(para.length > 0 && isBlockStart(lines[i] as string, lines[i + 1]))) {
      para.push((lines[i] as string).trim());
      i++;
    }
    out.push(`<p>${renderInline(para.join(' '))}</p>`);
  }
  return out.join('\n');
}

/**
 * The narrative's body: the title page (a band with the title and the first paragraph under it, then the rest), then
 * one `<section class="part" data-section="...">` per H2, each opening with its heading. The Summary carries the class
 * `summary`, which the print sheet puts on a page of its own.
 */
export function renderNarrative(md: string): string {
  const n = splitNarrative(md);
  const blocks = n.titlePage.split(/\n\s*\n/);
  const firstIsLead = blocks.length > 0 && !isBlockStart((blocks[0] as string).split('\n')[0] as string, undefined);
  const lead = firstIsLead ? (blocks[0] as string) : '';
  const rest = firstIsLead ? blocks.slice(1).join('\n\n') : n.titlePage;
  const words = n.title.split(' ');
  const titleHtml =
    words.length > 1 ? `${escapeHtml(words[0] as string)} <span class="accent">${escapeHtml(words.slice(1).join(' '))}</span>` : escapeHtml(n.title);
  const parts = [
    '<section class="title-page">' +
      `<header class="band"><h1 id="${slug(n.title)}">${titleHtml}</h1>` +
      (lead ? `<p class="lead">${renderInline(lead.replace(/\s*\n\s*/g, ' '))}</p>` : '') +
      '</header>' +
      `<div class="details">${renderMarkdown(rest)}</div>` +
      '</section>',
  ];
  for (const s of n.sections) {
    const cls = s.title === CHALLENGE.sections[0] ? 'part summary' : 'part';
    parts.push(
      `<section class="${cls}" data-section="${escapeHtml(s.title)}">` +
        `<h2 id="${slug(s.title)}">${renderInline(s.title)}</h2>${renderMarkdown(s.markdown)}</section>`,
    );
  }
  return parts.join('\n');
}
