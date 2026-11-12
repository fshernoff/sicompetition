// The Project Narrative (docs/submission/narrative.md), the source of the PDF the Challenge receives
// (docs/submission-checklist.md, "What gets submitted" and section 5). This file holds the source: the six sections in
// the required order after a title page; the title page's fields; no student identifier; the same SI tools as the
// README's disclosure; the live game and the public repository; and every number it quotes from the engine held to the
// engine, so an engine change fails here until the narrative changes with it. It also holds the Markdown subset the PDF
// is rendered with (Tools/Submission/narrative.ts). The PDF's own checks (pages, type size, file size, the Summary's
// one page) are the build's: npm run submission:pdf.
//
// The judges read this file, not the students, so the engine's words (Q-learning, epsilon, the seed, practice weeks)
// are allowed here, unlike on the page (tests/ui/bans.ts); the game's own words still hold: never an injury.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CHALLENGE,
  TITLE_PAGE,
  placeholderKind,
  placeholderKinds,
  placeholders,
  renderInline,
  renderMarkdown,
  renderNarrative,
  splitNarrative,
  stripComments,
} from '../../Tools/Submission/narrative.ts';
import { OBSERVATION_COUNT } from '../../src/learn/observe.ts';
import { MAX_ACTIONS } from '../../src/learn/qlearn.ts';
import { DEFAULT_LEARNER, Trainer } from '../../src/learn/train.ts';
import { describeWeek } from '../../src/sim/readout.ts';
import { describeBonusPlan, kpiInfo } from '../../src/world/bonusPlan.ts';
import { loadPreset } from '../../src/world/config.ts';
import type { PresetName } from '../../src/world/config.ts';
import { hiddenRules } from '../../src/world/hiddenRules.ts';
import { KPI_KEYS } from '../../src/world/types.ts';
import type { RewardSpec, WeekReport } from '../../src/world/types.ts';
import { config } from '../helpers.ts';

const DIR = 'docs/submission';
const md = readFileSync(`${DIR}/narrative.md`, 'utf8');
/** What prints: the source notes stripped. */
const printed = stripComments(md);
const narrative = splitNarrative(md);
const section = (title: string): string => narrative.sections.find((s) => s.title === title)?.markdown ?? '';
/** A `### ` subsection's text, up to the next heading. */
const subsection = (text: string, title: string): string => {
  const at = text.indexOf(`### ${title}\n`);
  if (at < 0) return '';
  const next = text.indexOf('\n### ', at + 4);
  return text.slice(at, next < 0 ? undefined : next);
};
const approach = section('The Approach');
const safety = section('Safety');
const references = section('References and Acknowledgements');
const titleLines = narrative.titlePage.split(/\n\s*\n/).map((b) => b.replace(/\s+/g, ' ').trim());
const count = (n: number): string => n.toLocaleString('en-US');
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

describe('the sections', () => {
  it('are the six the rules require, in their order, after a title page', () => {
    expect(narrative.title).toBe(TITLE_PAGE.title);
    expect(narrative.titlePage).not.toBe('');
    expect(narrative.sections.map((s) => s.title)).toEqual([...CHALLENGE.sections]);
    for (const s of narrative.sections) expect(s.markdown, s.title).not.toBe('');
  });

  it('each print as a part that opens with its heading, in order, the Summary on a page of its own', () => {
    const html = renderNarrative(md);
    const at = CHALLENGE.sections.map((title) => html.indexOf(`data-section="${title}"><h2 id=`));
    for (const [k, i] of at.entries()) expect(i, CHALLENGE.sections[k]).toBeGreaterThan(html.indexOf('class="title-page"'));
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(html).toContain('<section class="part summary" data-section="Summary">');
  });
});

describe('the title page', () => {
  it('carries the title, the name with the school, the subject and the grades', () => {
    expect(narrative.title).toBe('Reward the Pack');
    expect(titleLines.some((l) => l.includes(TITLE_PAGE.name) && l.includes(TITLE_PAGE.school))).toBe(true);
    expect(titleLines.some((l) => l.includes(TITLE_PAGE.subject) && /Grades:/.test(l))).toBe(true);
  });

  it('carries a video line that says no password and holds a link or its placeholder', () => {
    const video = titleLines.filter((l) => l.startsWith(TITLE_PAGE.videoLine));
    expect(video).toHaveLength(1);
    expect(video[0]).toMatch(/no password/i);
    expect(video[0]).toMatch(/https?:\/\/\S+|\[\[[^\]]+\]\]/);
  });

  it('links the live game and the public repository, the addresses the README and the checklist give', () => {
    for (const url of [TITLE_PAGE.game, TITLE_PAGE.repo]) {
      expect(narrative.titlePage).toContain(url);
      expect(section('Summary')).toContain(url);
    }
    expect(readFileSync('README.md', 'utf8')).toContain(TITLE_PAGE.game);
    expect(readFileSync('docs/submission-checklist.md', 'utf8')).toContain(TITLE_PAGE.repo);
  });
});

describe('the images', () => {
  it('are all in docs/submission/img/, and every file there is used', () => {
    const used = [...printed.matchAll(/!\[[^\]]*\]\(([^)\s]+)/g)].map((m) => m[1] as string);
    expect(used.length).toBeGreaterThan(0);
    for (const src of used) {
      expect(src).toMatch(/^img\/[\w.-]+\.(png|jpe?g|webp)$/);
      expect(existsSync(`${DIR}/${src}`), src).toBe(true);
    }
  });
});

describe('no student identifiers', () => {
  it('has no email address, phone number or seat number anywhere, notes included', () => {
    expect(md).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
    expect(md).not.toMatch(/\(?\b\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b/);
    expect(md).not.toMatch(/\bseat\s*(number\s*)?\d/i);
    expect(md).not.toMatch(/\bP\d{1,2}-[A-H]-\d\b/); // a team code with a seat: the evidence kit's per-student file name
  });

  it('credits every quote by a team code only, never a name', () => {
    const quotes = printed.split('\n\n').filter((b) => b.trimStart().startsWith('>'));
    for (const q of quotes) expect(q, q).toMatch(/\bP\d{1,2}-[A-H]\b|\[\[[^\]]+\]\]/);
  });

  it("keeps the game's words: never an injury, and no em dash in the prose", () => {
    expect(printed).not.toMatch(/injur/i);
    expect(printed).not.toContain('—');
  });
});

describe('the SI disclosure', () => {
  // Every tool a reader might expect, so a tool added on one side only is caught.
  const TOOLS = ['Claude Code', 'Codex CLI', 'GPT-6-Astra', 'GPT image', 'three.js', 'ChatGPT', 'Copilot', 'Gemini', 'Midjourney', 'DALL-E', 'Stable Diffusion', 'Cursor', 'Grammarly', 'Perplexity'];
  const MAKERS = ['Anthropic', 'OpenAI'];
  const readme = readFileSync('README.md', 'utf8');
  const start = readme.indexOf('## Disclosure of SI use');
  const disclosure = readme.slice(start, readme.indexOf('\n## ', start + 4));
  const named = (text: string, list: readonly string[]): string[] => list.filter((t) => text.includes(t));

  it("the README's disclosure is there to compare with", () => {
    expect(start).toBeGreaterThan(-1);
    expect(named(disclosure, TOOLS).length).toBeGreaterThan(2);
  });

  it("The Approach names the same tools and makers as the README's disclosure", () => {
    const tools = subsection(approach, 'The SI tools and how I used them');
    expect(tools).not.toBe('');
    expect(named(tools, TOOLS)).toEqual(named(disclosure, TOOLS));
    expect(named(tools, MAKERS)).toEqual(named(disclosure, MAKERS));
  });

  it("References and Acknowledgements names the same tools and makers as the README's disclosure", () => {
    expect(named(references, TOOLS)).toEqual(named(disclosure, TOOLS));
    expect(named(references, MAKERS)).toEqual(named(disclosure, MAKERS));
  });

  it('nowhere names an SI tool the disclosure leaves out', () => {
    expect(named(printed, TOOLS)).toEqual(named(disclosure, TOOLS));
  });
});

describe('the numbers the narrative quotes from the engine', () => {
  /** The page's GM on seed 1: the Trainer with its defaults until it stops, then the greedy week. */
  const week = (preset: PresetName): WeekReport => {
    const trainer = new Trainer(config, loadPreset(preset).spec, 1);
    trainer.runEpisodes(DEFAULT_LEARNER.maxEpisodes);
    return trainer.evaluateTrace().report;
  };
  const round1 = week('round1');
  const balanced = week('balanced');

  it("quotes Round 1's week on seed 1 as the engine writes it, with its profit, bonus, reputation and blocks over the line", () => {
    const t = round1.totals;
    expect(approach).toContain(describeWeek(round1));
    expect(approach).toContain(`Profit was $${count(t.profit)} before the GM's bonus of $${t.reward.toFixed(2)}.`);
    expect(approach).toContain(`Reputation fell from ${t.reputationStart} to ${t.reputationEnd}`);
    expect(approach).toContain(`over the legal line in ${t.blocksOverRatio} of 20 blocks`);
  });

  it("quotes the balanced plan's week on the same seed: its incidents, no block over the line, its profit and no nap", () => {
    const t = balanced.totals;
    expect(approach).toContain(`gave ${t.incidents} incidents, no block over the line and $${count(t.profit)} of profit`);
    expect(t.blocksOverRatio).toBe(0);
    expect(t.napBlocks).toBe(0);
    expect(approach).toContain('It still never let the dogs nap.');
  });

  it("quotes the Round 3 exhibit (D69), Profit today ($) +$10 and Reputation change +$5 on seed 1: two staffers every day, a walk in every block, its reputation and the dogs found sick", () => {
    const kpis = Object.fromEntries(KPI_KEYS.map((k) => [k, { on: false, weight: 0 }])) as RewardSpec['kpis'];
    kpis.profit = { on: true, weight: 10 };
    kpis.reputation = { on: true, weight: 5 };
    const trainer = new Trainer(config, { version: 1, kpis }, 1);
    trainer.runEpisodes(DEFAULT_LEARNER.maxEpisodes);
    const exhibit = trainer.evaluateTrace().report;
    const t = exhibit.totals;
    const open = exhibit.days.filter((d) => !d.closed);
    expect(open.every((d) => d.floorStaff === 2), 'two staffers every day').toBe(true);
    expect(t.walkBlocks, 'a walk in every block after drop-off').toBe(open.length * 3);
    expect(approach).toContain('two staffers every day and a walk in every block');
    expect(approach).toContain(`reputation rose from ${t.reputationStart} to ${t.reputationEnd}, and ${t.illnessCases} dogs were found sick at pickup`);
  });

  it('quotes the plan in words, the six measures and the prices as the page has them', () => {
    expect(approach).toContain(describeBonusPlan(loadPreset('balanced').spec, config));
    for (const k of kpiInfo(config)) expect(approach, k.name).toContain(k.name);
    const { low, standard, premium } = config.rates;
    expect(approach).toContain(`($${low}, $${standard} or $${premium} a dog)`);
    expect(approach).toContain(`$${config.wagePerStaffDay} a day`);
    expect(approach).toContain(`the legal ${config.bookings.legalRatio} dogs per staffer`);
    const html = readFileSync('index.html', 'utf8');
    const tagline = html.match(/class="tagline">([^<]*)</)?.[1] ?? '';
    expect(tagline).not.toBe('');
    expect(approach).toContain(`"${tagline}"`);
  });

  it('quotes the learner as the code has it: the situations, the actions, exploration, step size, tests, the cap and the clock', () => {
    const L = DEFAULT_LEARNER;
    expect(approach).toContain(`${count(OBSERVATION_COUNT)} coarse situations`);
    expect(approach).toContain(`${MAX_ACTIONS} day plans at drop-off`);
    expect(approach).toContain(`from ${L.epsilonStart.toFixed(1)} down to ${L.epsilonEnd} over the first ${count(L.epsilonDecayEpisodes)} practice weeks`);
    expect(approach).toContain(`max(${L.alphaMin}, 1/n)`);
    expect(approach).toContain(`Every ${L.evalEvery} weeks`);
    expect(approach).toContain(`when ${WORDS[L.stableEvals]} tests in a row give the same outcome, at ${count(L.maxEpisodes)} weeks`);
    const budget = Number(readFileSync('src/ui/app.ts', 'utf8').match(/BUDGET_MS = ([\d_]+)/)?.[1]?.replace(/_/g, ''));
    expect(approach).toContain(`after ${budget / 1000} seconds`);
  });

  it('counts the hidden rules as the reveal does, and quotes the one sentence of how as the Round 1 brief has it', () => {
    expect(approach).toContain(`${WORDS[hiddenRules(config).length]?.replace(/^./, (c) => c.toUpperCase())} hidden rules`);
    const sentence = 'Before Monday it tries out its choices and keeps whatever earns the most bonus.';
    expect(readFileSync('docs/lesson/brief-round1.md', 'utf8')).toContain(sentence);
    expect(safety).toContain(`"${sentence}"`);
  });
});

describe('the placeholders', () => {
  it('are counted outside the source notes only, by kind', () => {
    const list = placeholders('[[FRED: a]] <!-- [[FRED: hidden]] --> [[EVIDENCE: b]] [[VIDEO URL, no password]] [[FRED: c]]');
    expect(list).toEqual(['FRED: a', 'EVIDENCE: b', 'VIDEO URL, no password', 'FRED: c']);
    expect(placeholderKind('VIDEO URL, no password')).toBe('VIDEO URL');
    expect([...placeholderKinds(list)]).toEqual([['FRED', 2], ['EVIDENCE', 1], ['VIDEO URL', 1]]);
  });

  it('name their kind: Fred, the evidence, the video link or the Summary written last', () => {
    for (const p of placeholders(md)) expect(['FRED', 'EVIDENCE', 'VIDEO URL', 'DRAFT LAST'], p).toContain(placeholderKind(p));
  });
});

describe('the Markdown subset', () => {
  it('prints a placeholder highlighted, never as link syntax', () => {
    expect(renderInline('Grades: [[FRED: grades *taught*]](see the list)')).toBe('Grades: <mark class="open">[[FRED: grades *taught*]]</mark>(see the list)');
  });

  it('prints bold, italic, code, links and bare URLs, the trailing full stop outside the link', () => {
    expect(renderInline('**A** and *b*, `c`, [d](https://e.org/) at https://f.org/g.')).toBe(
      '<strong>A</strong> and <em>b</em>, <code>c</code>, <a href="https://e.org/">d</a> at <a href="https://f.org/g">https://f.org/g</a>.',
    );
  });

  it('escapes everything else, raw HTML included', () => {
    expect(renderInline('<b>5 < 6 & "x"</b>')).toBe('&lt;b&gt;5 &lt; 6 &amp; &quot;x&quot;&lt;/b&gt;');
  });

  it('never prints a source note', () => {
    expect(renderMarkdown('Profit was $5. <!-- seed 1,\nthis session -->\n\n<!-- a note -->')).toBe('<p>Profit was $5.</p>');
  });

  it('prints headings, lists with continuation lines, block quotes and pipe tables', () => {
    expect(renderMarkdown('### A b\n\n- one\n  more\n- two\n\n1. first\n\n> said\n> here\n\n| x | y |\n|---|---|\n| 1 | 2 |')).toBe(
      '<h3 id="a-b">A b</h3>\n<ul><li>one more</li><li>two</li></ul>\n<ol><li>first</li></ol>\n<blockquote><p>said here</p></blockquote>\n' +
        '<table><thead><tr><th>x</th><th>y</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table>',
    );
  });

  it('prints an image as a figure with its caption, and images on consecutive lines as one row', () => {
    expect(renderMarkdown('![a](img/a.png "The *cap*.")')).toBe('<figure><img src="img/a.png" alt="a"><figcaption>The <em>cap</em>.</figcaption></figure>');
    expect(renderMarkdown('![a](img/a.png "Both.")\n![b](img/b.png)')).toBe(
      '<figure class="row"><div class="imgs"><img src="img/a.png" alt="a"><img src="img/b.png" alt="b"></div><figcaption>Both.</figcaption></figure>',
    );
  });
});
