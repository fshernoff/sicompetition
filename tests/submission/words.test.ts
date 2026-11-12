// The submission's own documents call the technology an SI, never the older two-letter word (D67), as the page and the
// sheets do: the narrative, the video's script, the how-to, the title card (everything Markdown or HTML under
// docs/submission/) and the checklist. Cited titles and company or product names keep their spelling as published
// (tests/ui/bans.ts, AI_ALLOWED); so do quotes of the official rules, should one ever carry the word.
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { aiWords } from '../ui/bans.ts';

const FILES = [
  ...readdirSync('docs/submission', { recursive: true, encoding: 'utf8' })
    .filter((f) => /\.(md|html)$/.test(f))
    .map((f) => `docs/submission/${f}`),
  'docs/submission-checklist.md',
];

describe('the submission says SI (D67)', () => {
  it('covers the narrative, the script, the how-to, the title card and the checklist', () => {
    for (const f of ['narrative.md', 'video-script.md', 'video-howto.md', 'title-card.html']) {
      expect(FILES).toContain(`docs/submission/${f}`);
    }
  });

  for (const file of FILES) {
    it(`${file} calls the technology an SI, never AI, but in a cited title or a company's name`, () => {
      expect(aiWords(readFileSync(file, 'utf8'))).toEqual([]);
    });
  }
});
