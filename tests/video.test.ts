import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The Challenge video's own files (docs/submission/, e2e/record.ts, the checklist's section 4). The title card is
// built like the page: nothing fetched from off the machine. The cursor a viewer sees in the clips is the recorder's,
// injected into the recording only; the page a class opens never draws one.
const GAME = 'https://fshernoff.github.io/sicompetition/';
const REPO = 'https://github.com/fshernoff/sicompetition';

describe('the video', () => {
  it('the title card loads no remote script, style, font or image', () => {
    const html = readFileSync('docs/submission/title-card.html', 'utf8');
    expect(html).not.toMatch(/(?:src|href)\s*=\s*["']?\s*(?:https?:)?\/\//i);
    expect(html).not.toMatch(/url\(\s*["']?\s*(?:https?:)?\/\//i);
    expect(html).not.toMatch(/@import/i);
    expect(html).toContain('@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2');
  });

  it('the title card names the game and the code, the teacher and the school', () => {
    const html = readFileSync('docs/submission/title-card.html', 'utf8');
    for (const words of ['Reward the Pack', 'Fredric Shernoff', 'Jupiter High School', GAME, REPO, 'Claude Code', 'Codex CLI', 'GPT image']) {
      expect(html).toContain(words);
    }
  });

  it("the title card's tagline is the page's, word for word (D67)", () => {
    const tagline = (html: string): string => html.match(/class="tagline">([^<]*)</)?.[1] ?? '';
    const page = tagline(readFileSync('index.html', 'utf8'));
    expect(page).not.toBe('');
    expect(tagline(readFileSync('docs/submission/title-card.html', 'utf8'))).toBe(page);
  });

  it('the recording cursor is the recorder\'s, never the page\'s', () => {
    const recorder = readFileSync('e2e/record.ts', 'utf8');
    expect(recorder).toContain('addInitScript');
    expect(recorder).toContain('rec-cursor');
    const shipped = [readFileSync('index.html', 'utf8')];
    for (const file of readdirSync('src', { recursive: true, encoding: 'utf8' })) {
      if (/\.(ts|css|html)$/.test(file)) shipped.push(readFileSync(`src/${file}`, 'utf8'));
    }
    for (const text of shipped) expect(text).not.toContain('rec-cursor');
  });
});
