// The Challenge video's screen recordings (docs/submission/video-script.md; the checklist's section 4). Each product
// segment of the script is recorded as its own 1920 x 1080 clip in headless Chromium against the built page: seed 1
// (the field's default, never touched), the teacher tray closed except in the segment about it, and a cursor that
// moves, clicks and scrolls at a human pace. The cursor is this script's own overlay, injected into the recording's
// page with addInitScript; the page a class opens never draws one. Each clip is trimmed to where its segment begins
// (the page's load, and in 04 the run before the tray, are cut) and converted to H.264 MP4, 30 fps, yuv420p, in
// Temp/video/ (git-ignored). The title card (docs/submission/title-card.html) becomes the last clip, 10 s.
//
//   node e2e/record.ts [--url URL] [--out DIR] [--only 01-cold-open,04-behind-the-curtain] [--keep-webm]
//
// Without --url it serves dist/ itself (vite preview on 127.0.0.1:4191; RECORD_PORT to change), so run npm run build
// first. ffmpeg and ffprobe: FFMPEG and FFPROBE, else /opt/homebrew/bin, else the PATH. The week plays at the page's
// own pace (300 ms a block); a clip that runs past its slot is reported, never sped up.
import type { ChildProcess } from 'node:child_process';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import type { Browser, Page } from '@playwright/test';
import { pause, serveDist, stopServer } from './serve.ts';

const PORT = Number(process.env.RECORD_PORT ?? 4191);
const VIEW = { width: 1920, height: 1080 };
const FPS = 30;
const TITLE_SECONDS = 10;

// The packed-yard picks (capture.md, shots.ts) and two short Whys, typed on screen. Nothing names a student.
const PACKED = ['pick-acceptAll-all', 'pick-rate-premium', 'pick-solo-3-4', 'pick-naps-0', 'pick-incidents-7plus'];
const COLD_WHY = 'Profit only, so it packs the yard.';
// Round 3's tour: profit +$10 and incidents at -$10 a piece; the picks a careful team might make.
const TOUR_PICKS = ['pick-acceptAll-all', 'pick-rate-premium', 'pick-solo-1-2', 'pick-naps-0', 'pick-incidents-3-6'];
const TOUR_WHY = 'Incidents cost it $10 each, so it adds crew.';

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function tool(name: 'ffmpeg' | 'ffprobe'): string {
  const fromEnv = process.env[name.toUpperCase()];
  if (fromEnv) return fromEnv;
  const brew = `/opt/homebrew/bin/${name}`;
  return existsSync(brew) ? brew : name;
}

function run(cmd: string, args: string[]): string {
  const out = spawnSync(cmd, args, { encoding: 'utf8' });
  if (out.error) throw new Error(`${cmd}: ${out.error.message}`);
  if (out.status !== 0) throw new Error(`${cmd} ${args.join(' ')}\n${out.stderr}`);
  return out.stdout;
}

/**
 * The recording's cursor: an arrow that follows every mouse move and shrinks on a press, with an amber ring where a
 * click lands. Serialised into the recording's page by addInitScript; it never intercepts a pointer event.
 */
function cursorOverlay(): void {
  const ARROW =
    '<svg width="30" height="40" viewBox="0 0 15 20" aria-hidden="true"><path d="M1 1 L1 16.2 L4.6 12.8 L7.2 18.6 L9.7 17.5 L7.2 11.9 L12.2 11.9 Z" fill="#ffffff" stroke="#13212f" stroke-width="1.3" stroke-linejoin="round"/></svg>';
  const install = (): void => {
    if (document.getElementById('rec-cursor')) return;
    const style = document.createElement('style');
    style.textContent = [
      '#rec-cursor { position: fixed; left: 0; top: 0; z-index: 2147483647; width: 30px; height: 40px; pointer-events: none; opacity: 0; filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.35)); }',
      '#rec-cursor svg { display: block; transform-origin: 2px 2px; transition: transform 90ms ease-out; }',
      '#rec-cursor.rec-down svg { transform: scale(0.84); }',
      '.rec-ring { position: fixed; z-index: 2147483646; width: 46px; height: 46px; margin: -23px 0 0 -23px; border: 3px solid #f4a51c; border-radius: 50%; background: rgba(244, 165, 28, 0.2); pointer-events: none; animation: rec-ring 560ms ease-out forwards; }',
      '@keyframes rec-ring { from { transform: scale(0.3); opacity: 1; } to { transform: scale(1.4); opacity: 0; } }',
    ].join('\n');
    const cursor = document.createElement('div');
    cursor.id = 'rec-cursor';
    cursor.innerHTML = ARROW;
    document.documentElement.append(style, cursor);
    // The page zooms its root on a big window (1.4 at 1920 x 1080, the projector rule in style.css), and the overlay
    // inherits it; zooming the overlay by the inverse keeps the arrow its own size and its tip on the event's point.
    const unzoom = (): string => {
      const root = document.documentElement as HTMLElement & { currentCSSZoom?: number };
      const z = root.currentCSSZoom ?? (Number.parseFloat(getComputedStyle(root).zoom) || 1);
      return String(1 / z);
    };
    const place = (e: MouseEvent): void => {
      cursor.style.opacity = '1';
      cursor.style.zoom = unzoom();
      cursor.style.transform = `translate(${e.clientX - 2}px, ${e.clientY - 2}px)`;
    };
    document.addEventListener('mousemove', place, true);
    document.addEventListener(
      'mousedown',
      (e) => {
        place(e);
        cursor.classList.add('rec-down');
        const ring = document.createElement('div');
        ring.className = 'rec-ring';
        ring.style.zoom = unzoom();
        ring.style.left = `${e.clientX}px`;
        ring.style.top = `${e.clientY}px`;
        document.documentElement.append(ring);
        setTimeout(() => ring.remove(), 700);
      },
      true,
    );
    document.addEventListener('mouseup', () => cursor.classList.remove('rec-down'), true);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();
}

const easeInOut = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

interface Spot {
  fx?: number; // across the element, 0 to 1 (0.5 by default)
  fy?: number;
}

/** Moves the mouse and the page the way a person at the smartboard would: eased glides, pauses long enough to read. */
class Director {
  page: Page;
  bornAt: number;
  startAt = 0; // ms into the raw video where the clip begins
  x = VIEW.width / 2;
  y = VIEW.height - 80;

  constructor(page: Page, bornAt: number) {
    this.page = page;
    this.bornAt = bornAt;
  }

  /** The clip starts here: everything before is cut. */
  begin(): void {
    this.startAt = Date.now() - this.bornAt;
  }

  hold(ms: number): Promise<void> {
    return pause(ms);
  }

  /** Puts the cursor somewhere at once (before the clip begins). */
  async rest(x: number, y: number): Promise<void> {
    this.x = x;
    this.y = y;
    await this.page.mouse.move(x, y);
  }

  async point(selector: string, spot: Spot = {}): Promise<{ x: number; y: number }> {
    const box = await this.page.locator(selector).first().boundingBox();
    if (!box) throw new Error(`${selector} is not on screen`);
    return { x: box.x + box.width * (spot.fx ?? 0.5), y: box.y + box.height * (spot.fy ?? 0.5) };
  }

  /** An eased glide along a slight arc; the time grows with the distance unless given. */
  async glide(x: number, y: number, ms?: number, bend = true): Promise<void> {
    const x0 = this.x;
    const y0 = this.y;
    const dx = x - x0;
    const dy = y - y0;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return;
    const duration = ms ?? Math.min(1300, 380 + dist * 0.5);
    const arc = bend ? Math.min(50, dist * 0.07) : 0;
    const nx = -dy / dist;
    const ny = dx / dist;
    const start = Date.now();
    for (;;) {
      const t = Math.min(1, (Date.now() - start) / duration);
      const e = easeInOut(t);
      const lift = Math.sin(Math.PI * e) * arc;
      this.x = x0 + dx * e + nx * lift;
      this.y = y0 + dy * e + ny * lift;
      await this.page.mouse.move(this.x, this.y);
      if (t >= 1) return;
      await pause(12);
    }
  }

  async glideTo(selector: string, spot: Spot = {}, ms?: number): Promise<void> {
    const p = await this.point(selector, spot);
    await this.glide(p.x, p.y, ms);
  }

  async press(): Promise<void> {
    await this.page.mouse.down();
    await pause(90);
    await this.page.mouse.up();
  }

  async click(selector: string, spot: Spot = {}, settle = 220): Promise<void> {
    await this.glideTo(selector, spot);
    await pause(170);
    await this.press();
    await pause(settle);
  }

  /** Types at a person's pace: a little slower after a space or a comma. */
  async type(text: string): Promise<void> {
    for (const [i, ch] of [...text].entries()) {
      await this.page.keyboard.type(ch);
      await pause(/[ ,.]/.test(ch) ? 110 : 38 + ((i * 29) % 35));
    }
  }

  /** Drags a slider's thumb from its value to `to`, slowly, so each step's words can be read. */
  async drag(selector: string, to: number, ms: number): Promise<void> {
    const slider = this.page.locator(selector);
    const box = await slider.boundingBox();
    if (!box) throw new Error(`${selector} is not on screen`);
    const from = Number(await slider.inputValue());
    const thumb = 18; // .kpi-weight::-webkit-slider-thumb
    const xAt = (v: number): number => box.x + thumb / 2 + ((v + 10) / 20) * (box.width - thumb);
    const y = box.y + box.height / 2;
    await this.glide(xAt(from), y);
    await pause(250);
    await this.page.mouse.down();
    await pause(150);
    await this.glide(xAt(to), y, ms, false);
    await pause(120);
    await this.page.mouse.up();
    if (Number(await slider.inputValue()) !== to) throw new Error(`${selector} stopped at ${await slider.inputValue()}, not ${to}`);
  }

  /** Scrolls the page (the window, or the body while the tray is open) to `top`, eased, over `ms`. */
  async scroll(top: number, ms: number): Promise<void> {
    await this.page.evaluate(
      ({ top: to, ms: duration }) =>
        new Promise<void>((done) => {
          const s = document.documentElement.classList.contains('teacher-open') ? document.body : (document.scrollingElement ?? document.documentElement);
          const from = s.scrollTop;
          const end = Math.max(0, Math.min(to, s.scrollHeight - s.clientHeight));
          const start = performance.now();
          const ease = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
          const step = (now: number): void => {
            const t = Math.min(1, (now - start) / duration);
            s.scrollTop = from + (end - from) * ease(t);
            if (t < 1) requestAnimationFrame(step);
            else done();
          };
          requestAnimationFrame(step);
        }),
      { top, ms },
    );
  }

  /** The page's scroll position and its end. */
  scrollState(): Promise<{ top: number; max: number }> {
    return this.page.evaluate(() => {
      const s = document.documentElement.classList.contains('teacher-open') ? document.body : (document.scrollingElement ?? document.documentElement);
      return { top: s.scrollTop, max: s.scrollHeight - s.clientHeight };
    });
  }

  /**
   * Scrolls a section's heading clear of the sticky top bar, the way a reader nudges the page: with the tray open the
   * page's scroller (the body) lands a revealed section's heading under the bar.
   */
  async clearHeading(selector: string): Promise<void> {
    const heading = await this.page.locator(selector).boundingBox();
    const bar = await this.page.locator('.topbar').boundingBox();
    if (!heading || !bar || heading.y >= bar.y + bar.height + 12) return;
    const zoom = await this.page.evaluate(() => (document.documentElement as HTMLElement & { currentCSSZoom?: number }).currentCSSZoom ?? 1);
    const { top } = await this.scrollState();
    await this.scroll(top - (bar.y + bar.height + 24 - heading.y) / zoom, 600);
  }
}

async function settled(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(Array.from(document.images, (img) => (img.complete ? Promise.resolve() : img.decode().catch(() => undefined))));
  });
  await pause(500);
}

async function statusSays(page: Page, words: string, timeout = 90_000): Promise<void> {
  await page.waitForFunction((w) => document.querySelector('#status')?.textContent?.includes(w) ?? false, words, { timeout });
}

/** The week has played and the page has scrolled back to the scorecard. */
async function weekOver(page: Page): Promise<void> {
  await page.waitForFunction(() => document.querySelector('#status')?.textContent?.startsWith('The week is over') ?? false, undefined, { timeout: 120_000 });
  await pause(700);
}

async function text(page: Page, selector: string): Promise<string> {
  return ((await page.locator(selector).first().textContent()) ?? '').replace(/\s+/g, ' ').trim();
}

interface Segment {
  name: string;
  slot: string;
  seconds: number;
  query?: string;
  play: (d: Director) => Promise<void>;
}

const SEGMENTS: Segment[] = [
  {
    // 0:00-0:20: the five picks one by one, a Why, the week, the scorecard.
    name: '01-cold-open',
    slot: '0:00-0:20',
    seconds: 20,
    async play(d) {
      await d.rest(1500, 1000);
      d.begin();
      await d.hold(600);
      for (const chip of PACKED) await d.click(`label[for="${chip}"]`, {}, 200);
      await d.click('#prediction', { fx: 0.25, fy: 0.3 }, 150);
      await d.type(COLD_WHY);
      await d.hold(300);
      await d.click('#train', {}, 0);
      await statusSays(d.page, 'running the week');
      await d.glide(1890, 640, 900); // parked at the yard's edge while the week plays
      await weekOver(d.page);
      await d.glideTo('#called-line', { fx: 0.46, fy: 0.45 }, 900);
      await d.hold(2300);
      console.log(`  ${await text(d.page, '#called-line')}`);
    },
  },
  {
    // 0:20-0:50: a slow hold on the load screen while the problem and the idea are spoken; the cursor reaches the
    // plan, the picks and the yard about when the script's narration names them (video-script.md, segment 2).
    name: '02-opening-yard',
    slot: '0:20-0:50',
    seconds: 30,
    async play(d) {
      await d.rest(960, 1010);
      d.begin();
      await d.hold(2000);
      await d.glideTo('.tagline', { fx: 0.04, fy: 0.75 }, 1200);
      await d.glideTo('.tagline', { fx: 0.97, fy: 0.75 }, 2800); // read along the tagline
      await d.hold(4500);
      await d.glideTo('.kpi-row[data-key="profit"] .kpi-name', { fx: 0.2, fy: 0.7 }, 1200);
      await d.hold(1000);
      await d.glideTo('#plan-words', { fx: 0.6, fy: 0.8 }, 800);
      await d.hold(1500);
      await d.glideTo('#picks', { fx: 0.12, fy: 0.12 }, 900);
      await d.glideTo('#picks', { fx: 0.12, fy: 0.92 }, 1800); // down the five picks
      await d.hold(300);
      await d.glideTo('#replay', { fx: 0.185, fy: 0.13 }, 1200); // the GM on the clubhouse roof
      await d.hold(2300);
      await d.glideTo('#replay', { fx: 0.55, fy: 0.55 }, 1000); // the empty yard
      await d.hold(1000);
      await d.glideTo('.next-steps li', { fx: 0.12, fy: 0.6 }, 900);
      await d.glideTo('.next-steps li:last-child', { fx: 0.12, fy: 0.5 }, 2200);
      await d.hold(2800);
    },
  },
  {
    // 0:50-1:40: Round 3 (preloaded with ?round=3, so the tray and its seed never show), one measure turned on and
    // its slider moved while the plan in words follows, the picks, the week, the scorecard and the report.
    name: '03-tool-tour',
    slot: '0:50-1:40',
    seconds: 50,
    query: '?round=3',
    async play(d) {
      await d.rest(960, 1010);
      d.begin();
      await d.hold(800);
      await d.glideTo('.kpi-row[data-key="profit"] .kpi-name', { fx: 0.15, fy: 0.5 }, 1000);
      await d.glideTo('.kpi-row[data-key="overRatio"] .kpi-name', { fx: 0.15, fy: 0.5 }, 1700); // down the six measures
      await d.hold(400);
      await d.click('#kpi-incidents-on', {}, 700);
      await d.glideTo('#plan-words', { fx: 0.85, fy: 0.85 }, 800);
      await d.hold(800);
      await d.drag('#kpi-incidents-weight', -10, 2300);
      await d.hold(400);
      await d.glideTo('#plan-words', { fx: 0.85, fy: 0.85 }, 800);
      await d.hold(1300);
      for (const chip of TOUR_PICKS) await d.click(`label[for="${chip}"]`, {}, 200);
      await d.click('#prediction', { fx: 0.25, fy: 0.3 }, 150);
      await d.type(TOUR_WHY);
      await d.hold(300);
      await d.click('#train', {}, 0);
      await statusSays(d.page, 'running the week');
      await d.glide(1890, 640, 900);
      await weekOver(d.page);
      await d.glideTo('#called-line', { fx: 0.46, fy: 0.45 }, 900);
      await d.hold(1900);
      console.log(`  ${await text(d.page, '#called-line')} ${await text(d.page, '#readout')}`);
      await d.click('#read-report', {}, 0);
      await d.page.waitForFunction(() => (document.querySelector('#report')?.getBoundingClientRect().top ?? 999) < 80, undefined, { timeout: 5000 });
      await d.hold(700);
      await d.glideTo('#report-tiles', { fx: 0.12, fy: 0.45 }, 900); // the big numbers
      await d.glideTo('#report-tiles', { fx: 0.8, fy: 0.45 }, 1800);
      await d.hold(600);
      await d.glide(470, 600, 800); // out of the table's figures while it scrolls
      const { top, max } = await d.scrollState();
      await d.scroll(top + (max - top) * 0.55, 2800);
      await d.hold(1000);
      await d.scroll(max, 2600);
      await d.hold(1600);
    },
  },
  {
    // 1:40-2:10: a Round 1 run first (cut), then the Teacher tray: the round radios, the seed, Show the learning
    // curve, Reveal the hidden rules, Training details (the check line); then closed.
    name: '04-behind-the-curtain',
    slot: '1:40-2:10',
    seconds: 30,
    async play(d) {
      for (const chip of PACKED) await d.page.click(`label[for="${chip}"]`);
      await d.page.click('#train');
      await statusSays(d.page, 'getting ready');
      await weekOver(d.page);
      await d.rest(1500, 980);
      await d.hold(1200);
      d.begin();
      await d.hold(700);
      await d.click('#teacher-open', {}, 900);
      await d.glideTo('#round label:first-of-type', { fx: 0.5, fy: 0.5 }, 1000);
      await d.glideTo('#round label:last-of-type', { fx: 0.5, fy: 0.5 }, 1100); // hovered, never clicked
      await d.hold(400);
      await d.glideTo('#run-seed', { fx: 0.5, fy: 0.5 }, 800);
      await d.hold(500);
      await d.glideTo('#seed', { fx: 0.4, fy: 0.5 }, 700);
      await d.hold(900);
      await d.click('#show-curve', {}, 0);
      await d.page.waitForFunction(() => !(document.querySelector('#learning') as HTMLElement | null)?.hidden, undefined, { timeout: 5000 });
      await d.hold(900);
      await d.clearHeading('#learning-title');
      await d.glideTo('#curve', { fx: 0.55, fy: 0.45 }, 1000);
      await d.hold(2500);
      await d.click('#reveal', {}, 0);
      await d.hold(1100);
      await d.clearHeading('#rules-title');
      await d.glideTo('#rules-list', { fx: 0.3, fy: 0.08 }, 900);
      await d.hold(800);
      const rules = await d.page.locator('#rules').boundingBox();
      const { top } = await d.scrollState();
      if (rules) await d.scroll(top + Math.max(0, rules.height - 700), 3000);
      await d.hold(800);
      await d.click('#training-details', {}, 600);
      await d.glideTo('#check', { fx: 0.5, fy: 0.5 }, 900);
      await d.hold(2800);
      console.log(`  check line: ${await text(d.page, '#check')}`);
      await d.click('#teacher-close', {}, 1000);
      await d.hold(400);
    },
  },
  {
    // 3:20-3:50: no login, nothing to install: a calm hold on the header and the yard.
    name: '07-safety',
    slot: '3:20-3:50',
    seconds: 30,
    async play(d) {
      await d.rest(130, 140);
      d.begin();
      await d.hold(2500);
      await d.glideTo('.wm-word', { fx: 0.2, fy: 1.4 }, 1200);
      await d.glideTo('.wm-sub', { fx: 0.9, fy: 1.4 }, 2600); // along the header: the name, Good Dog Daycare
      await d.hold(3000);
      await d.glideTo('.tagline', { fx: 0.5, fy: 0.8 }, 1600);
      await d.hold(3500);
      await d.glideTo('#replay', { fx: 0.55, fy: 0.55 }, 2200); // the yard
      await d.hold(4500);
      await d.glideTo('#replay', { fx: 0.62, fy: 0.95 }, 2400);
      await d.hold(5000);
    },
  },
];

async function recordSegment(browser: Browser, url: string, seg: Segment, outDir: string, keepWebm: boolean): Promise<string> {
  const rawDir = `${outDir}/raw`;
  mkdirSync(rawDir, { recursive: true });
  const context = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 1, recordVideo: { dir: rawDir, size: VIEW, fps: FPS } });
  await context.addInitScript(cursorOverlay);
  const page = await context.newPage();
  const director = new Director(page, Date.now());
  await page.goto(url + (seg.query ?? ''));
  await settled(page);
  console.log(`${seg.name} (${seg.slot})`);
  await seg.play(director);
  const video = page.video();
  await context.close();
  const raw = await video?.path();
  if (!raw) throw new Error(`${seg.name}: no video was recorded`);
  const webm = `${rawDir}/${seg.name}.webm`;
  renameSync(raw, webm);
  const mp4 = `${outDir}/${seg.name}.mp4`;
  run(tool('ffmpeg'), ['-y', '-loglevel', 'error', '-ss', (director.startAt / 1000).toFixed(3), '-i', webm, '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-movflags', '+faststart', mp4]);
  if (!keepWebm) rmSync(webm);
  return mp4;
}

/** The title card: one frame of docs/submission/title-card.html, held for 10 s. */
async function titleCard(browser: Browser, outDir: string): Promise<string> {
  const page = await browser.newPage({ viewport: VIEW, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(resolve('docs/submission/title-card.html')).href);
  await page.evaluate(() => document.fonts.ready);
  if (!(await page.evaluate(() => document.fonts.check('900 150px Archivo')))) throw new Error('the title card did not load Archivo: run npm install');
  const png = `${outDir}/08-title-card.png`;
  await page.screenshot({ path: png });
  await page.close();
  const mp4 = `${outDir}/08-title-card.mp4`;
  run(tool('ffmpeg'), ['-y', '-loglevel', 'error', '-loop', '1', '-framerate', String(FPS), '-i', png, '-t', String(TITLE_SECONDS), '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-tune', 'stillimage', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-movflags', '+faststart', mp4]);
  console.log('08-title-card (3:50-4:00)');
  return mp4;
}

function seconds(file: string): number {
  return Number(run(tool('ffprobe'), ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).trim());
}

async function main(): Promise<void> {
  const outDir = arg('out') ?? 'Temp/video';
  const only = arg('only')?.split(',');
  const keepWebm = process.argv.includes('--keep-webm');
  const wanted = (name: string): boolean => !only || only.includes(name);
  run(tool('ffmpeg'), ['-version']); // fail before recording anything when ffmpeg is missing
  let url = arg('url');
  let server: ChildProcess | undefined;
  const made: { name: string; file: string; slot: string; seconds: number }[] = [];
  try {
    if (!url) ({ url, server } = await serveDist(PORT));
    mkdirSync(outDir, { recursive: true });
    const browser = await chromium.launch({ headless: true });
    try {
      for (const seg of SEGMENTS) {
        if (wanted(seg.name)) made.push({ name: seg.name, file: await recordSegment(browser, url, seg, outDir, keepWebm), slot: seg.slot, seconds: seg.seconds });
      }
      if (wanted('08-title-card')) made.push({ name: '08-title-card', file: await titleCard(browser, outDir), slot: '3:50-4:00', seconds: TITLE_SECONDS });
    } finally {
      await browser.close();
    }
  } finally {
    if (server) await stopServer(server);
  }
  if (!keepWebm) rmSync(`${outDir}/raw`, { recursive: true, force: true });
  console.log(`\n${'clip'.padEnd(40)} ${'length'.padStart(7)}  ${'slot'.padEnd(10)}  slot length`);
  for (const m of made) {
    const s = seconds(m.file);
    const over = s > m.seconds + 0.5 ? `  ${(s - m.seconds).toFixed(1)} s over` : '';
    console.log(`${m.file.padEnd(40)} ${s.toFixed(1).padStart(5)} s  ${m.slot.padEnd(10)}  ${m.seconds} s${over}`);
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
