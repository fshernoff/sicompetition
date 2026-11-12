# The video: script and shot list

The 4:00 video for the Challenge, on the eight segments of `docs/submission-checklist.md` section 4. Fred narrates it
himself and approves every word. The video shows the product with his voice over it: no student appears or is heard,
no student name or face, no classroom footage (Fred's call, Oct 28).

**How to read this.** Each segment gives its slot, the clip that covers it, what is on screen second by second, and the
narration in Fred's first person. `[[FRED: ...]]` marks a choice that is Fred's to make. `[[EVIDENCE: ...]]` marks a
number or the one quote that arrives with the evidence script (checklist section 3, Dec 5 to 8); a quote is credited by
team code only, never a name. The narration is written for about 150 words a minute, with room to breathe; the word
counts below count a number or a team code as it is spoken, and give each placeholder its likely length.

**The rules it must meet** (checklist, "What gets submitted"): one video, 4:00 at most (the judges stop at 4:00, and
credits count), 300 MB at most, horizontal, on a link with no password.

**The clips** come from `npm run build`, then `npm run record`: headless Chromium against the built page at
1920 x 1080, seed 1 (the field's default), the Teacher tray closed except in segment 4, a visible cursor, H.264 MP4 at
30 fps in `Temp/video/` (git-ignored). The week plays at the page's own pace, 300 ms a block; a clip is cut in the
edit, never sped up. Segments 5 and 6 are recorded after the evidence is in (see their sections).

## The cut

The slots are the checklist's. The clips run a little long or short of them, so the cut places each clip end to end;
with segment 5 at 38 s and segment 6 at 28 s the whole video is 3:55. The clip lengths are the Nov 12 recording's,
on the page as G6 shipped it (`main` at `2950afc`); a new run moves them by a few tenths of a second. Record on a
quiet machine: under a heavy load a clip stalls on a held frame (one run of 04 held for eight minutes) and must be
made again (`--only` with its name).

| # | Segment | Slot | Clip | Clip length | In the cut | Words | Spoken |
|---|---|---|---|---|---|---|---|
| 1 | Cold open | 0:00–0:20 | `01-cold-open.mp4` | 22.0 s | 0:00.0–0:22.0 | 44 | 18 s |
| 2 | The problem and the idea | 0:20–0:50 | `02-opening-yard.mp4` | 29.6 s | 0:22.0–0:51.6 | 65 | 26 s |
| 3 | The tool | 0:50–1:40 | `03-tool-tour.mp4` | 49.1 s | 0:51.6–1:40.7 | 106 | 42 s |
| 4 | Behind the curtain | 1:40–2:10 | `04-behind-the-curtain.mp4` | 29.6 s | 1:40.7–2:10.3 | 57 | 23 s |
| 5 | The students' work | 2:10–2:50 | `05-team-plans.mp4` (Dec 5–8) | 38 s, target | 2:10.3–2:48.3 | about 84 | 34 s |
| 6 | Evidence | 2:50–3:20 | `06-evidence.mp4` (Dec 5–8) | 28 s, target | 2:48.3–3:16.3 | about 63 | 25 s |
| 7 | Safety and spread | 3:20–3:50 | `07-safety.mp4` | 28.6 s | 3:16.3–3:44.9 | about 57 | 23 s |
| 8 | Title card | 3:50–4:00 | `08-title-card.mp4` | 10.0 s | 3:44.9–3:54.9 | 18 | 7 s |
| | **Total** | | | | **3:54.9** | **about 494** | **about 3:18** |

About 37 s of the 3:55 is breathing room: pauses, and the week playing with no voice over it. If segment 5 or 6 runs
long, trim the static holds at the end of 2 (the "What happens next" card) or 7 (the yard) first.

## 1. Cold open (0:00–0:20)

**Clip:** `01-cold-open.mp4`, 22.0 s (2.0 s over the slot: the week plays at its own pace; the cut absorbs it).

**On screen:** Round 1 at load. 0–9 s: the five picks made one by one (every booking on all 5 days, premium, 1 staffer
on 3 or 4 days, no naps, 7 or more incidents) and a short Why typed ("Profit only, so it packs the yard."). 9 s: Put
the GM to work; the page slides to the yard and the GM is getting ready, "What happens next" under the yard. 10–18 s: the packed yard plays the week, block
by block. 18–22 s: the scorecard, "You called 5 of 5.", the cursor resting beside it.

**Narration** (start at once; "A packed yard" lands as the week starts):

> In my class, students own a dog daycare. The GM is an SI. Their only lever is its bonus plan, and this one pays for
> profit. A packed yard. One staffer most days. No naps. Nobody told it to do that. The plan did.

44 words, about 18 s.

[[FRED: the last line. "Nobody told it to do that. The plan did." follows the checklist. The team on screen called
all five, so an alternative is "They saw it coming: five of five. The plan told it what to do."]]

## 2. The problem and the idea (0:20–0:50)

**Clip:** `02-opening-yard.mp4`, 29.6 s.

**On screen:** a slow hold on the load screen. 0–6 s: the cursor reads along the tagline, "Good Dog Daycare. You own
it. The GM is an SI: it runs the week, and you write its bonus plan." 6–11 s: it rests there. 11–15 s: the bonus plan
(Profit today, then the plan in words, "Each day, the GM earns $10 per $100 of profit."). 15–18 s: down the five picks.
18–21 s: the GM on the clubhouse roof. 21–23 s: the empty yard. 23–29 s: "What happens next".

**Narration** (the problem over the tagline; the idea as the cursor reaches the plan):

> My students will hire SIs and manage them. Almost none of them have watched one optimise. Given only a bonus plan,
> like this GM, an SI does what it's paid for, not what you meant. Teams own the daycare and write the GM's bonus plan.
> They predict what it will do. Then it runs one week, and they find out what they really paid for.

65 words, about 26 s. ("Given only a bonus plan, like this GM" keeps the claim to the kind of SI the game shows, D68: no claim
about every SI.)

[[FRED: "Almost none of them have watched one optimise" is the checklist's claim about your students; keep it only if it
is true of your classes, or say "Most of them have never watched one optimise."]]

## 3. The tool (0:50–1:40)

**Clip:** `03-tool-tour.mp4`, 49.1 s. Round 3, preloaded with `?round=3` on the address so the tray and its seed never
show.

**On screen:** 0–4 s: the cursor runs down the six measures and their sliders. 4–5 s: Incidents switched on (−$5).
6–9 s: its slider dragged to −$10, the plan in words changing at every step ("... and loses $8 per incident.", then
$10). 10–15 s: the five picks (every booking on all 5 days, premium, 1 staffer on 1 or 2 days, no naps, 3 to 6
incidents). 15–18 s: a short Why ("Incidents cost it $10 each, so it adds crew.") and Put the GM to work. 18–28 s: the
week. 28–32 s: the scorecard, "You called 4 of 5." (the bookings pick missed: the GM took every booking on 4 days, not
5). 32–36 s: Read the weekly P&L; the five big numbers (profit after the GM's bonus $4,471.50, paid to the GM
−$463.50, 3 incidents, reputation 50 → 39, 4 of 20 blocks over 15 dogs per staffer). 36–49 s: a slow scroll through
the table to its last row.

**Narration** (the slider sentence while it moves; "Four of five" on the scorecard; the P&L line during the scroll):

> By round three, teams have six measures. Each one has a dollar amount, and the plan reads back in plain words as they
> move a slider. Here, the GM loses ten dollars for every incident. The team makes five picks about the week, then puts
> the GM to work. It gets ready, then runs the floor, block by block. The scorecard sets each pick beside what it did.
> Four of five. It still took every booking on four days, but it added crew, and incidents fell from seven to three.
> Then the weekly P&L: revenue, costs, what the owners keep, then the GM's pay.

106 words as spoken ("P&L" is three), about 42 s.

## 4. Behind the curtain (1:40–2:10)

**Clip:** `04-behind-the-curtain.mp4`, 29.6 s. The Round 1 run on seed 1 is made first and cut, so the
clip opens on its scorecard.

**On screen:** 1 s: the Teacher tray opens. 2–6 s: the round radios (hovered, not clicked), then "Seed 1" and the next
run's seed. 7–13 s: Show the learning curve; the page scrolls to "The learning curve (the teacher's view)": each
practice week's bonus in grey, the average of the last 100 in navy, the orange marks. 13–21 s: Reveal the hidden
rules; "The hidden rules of Good Dog Daycare", H1 to H12, scrolled slowly. 21–28 s: Training details opens the check
line, "Weeks trained 24,000 · ε 0.10 · evaluations 49 · stable · target met · 0.3 s" (the seconds are this Mac's; a
Chromebook takes longer). 28–31 s: the tray closes.

**Narration** (for the judges: the engine is named here and nowhere else):

> This is the teacher's tray: three rounds, and a fixed seed. Same seed, same week, every time. Underneath, the GM is
> tabular Q-learning. This curve is its bonus over twenty-four thousand practice weeks before Monday. These are the
> daycare's twelve hidden rules; the class sees them at the end. And all the code is public.

57 words as spoken, about 23 s.

[[FRED: whether to name a time for the Chromebook ("under a minute on a school Chromebook", D6) once you have timed
it at the live address; the 0.3 s on screen is this Mac's.]]

## 5. The students' work (2:10–2:50)

**Clip:** `05-team-plans.mp4`, recorded Dec 5 to 8 once Fred has chosen the team; target 38 s.

**On screen** (the plan): one team's three bonus plans, Rounds 1 to 3, re-entered by hand from its export files and
run on seed 1. The page has no import, so for each round the recording opens the page with `?round=N`, sets the
export's `plan` with the toggles and sliders, makes the team's five picks, and puts the GM to work. Rounds 2 and 3 take
the picks from the export's `predictionPicks`. Round 1 is one smartboard run for the whole class, so its export carries
the class's picks: take the team's own five from its Round 1 brief, where it circled them and marked each called or
missed against that run (the same plan and seed give the same week, so the count on screen matches the brief). The
Why box stays empty (the students' words appear only as the one quote, below). Check that each export's `seed` is 1;
if one is not, say "on the class seed" and use seed 1 anyway. In the cut, each round is about 10 s: the plan in words
(3 s), then straight to the scorecard (5 s), "You called N of 5." readable, the week itself cut out. The last 8 s: the
quote as on-screen text in the title card's look (navy, amber, Archivo), credited "Team [[EVIDENCE: team code]]".
Claude adds the segment to `e2e/record.ts` when the files are chosen.

**Narration:**

> This is one team's work, team [[EVIDENCE: team code, e.g. "P4-C"]], re-entered from their saved runs on the same
> seed. In round one, everyone gets the profit plan. They called [[EVIDENCE: N]] of five. In round two, they added
> [[EVIDENCE: the measures they turned on, in words, about 6 words]]. They called [[EVIDENCE: N]]. In round three,
> [[EVIDENCE: what their plan paid for, in words, about 10 words]]. [[EVIDENCE: N]] of five. On the exit ticket, one
> of them wrote: [[EVIDENCE: the one quote, 15 words at most, credited by team code only]].

47 words fixed, about 84 with the placeholders, about 34 s.

[[FRED: the team. Pick the one whose three rounds tell the clearest story, not only the best score; the quote may come
from any team, credited by its own code.]]

## 6. Evidence (2:50–3:20)

**Clip:** `06-evidence.mp4`, made Dec 5 to 8 from the evidence script's output; target 28 s.

**On screen** (the plan): a card in the title card's look, three lines built one at a time as they are spoken, then
the PDF's two figures if they read at video size:

- Concept check, out of 12: before [[EVIDENCE: pre mean]], after [[EVIDENCE: post mean]] (n = [[EVIDENCE: students]]).
- Full marks on question 5 (predicts how a plan gets gamed): [[EVIDENCE: pre share]] → [[EVIDENCE: post share]].
- Picks called, of 5: Round 1 [[EVIDENCE: mean]], Round 2 [[EVIDENCE: mean]], Round 3 [[EVIDENCE: mean]]
  ([[EVIDENCE: teams]] teams).

Claude builds it as `docs/submission/evidence-card.html` beside the title card and records it like the title card.
The concept check was revised on Nov 12 (five questions about an SI in charge, three about people); a class that sat
the earlier form as its pre-check sits it again after, and the card gives the two forms apart, never one gain across
both (checklist section 5).

**Narration:**

> Did it work? On the concept check, the class averaged [[EVIDENCE: pre mean]] out of twelve before the unit and
> [[EVIDENCE: post mean]] after. On the question that asks them to predict how a pay plan gets gamed, full marks went
> from [[EVIDENCE: pre share]] to [[EVIDENCE: post share]]. Picks called: [[EVIDENCE: round 1 mean]] of five in round
> one, [[EVIDENCE: round 3 mean]] in round three.

47 words fixed, about 63 with the numbers spoken, about 25 s.

[[FRED: if the numbers do not show a gain, say what they do show; the sentence frames above are neutral on purpose.]]

## 7. Safety and spread (3:20–3:50)

**Clip:** `07-safety.mp4`, 28.6 s.

**On screen:** a calm hold on the load screen. 0–6 s: the cursor runs along the header (the name, Good Dog Daycare: no
sign-in, no account). 6–14 s: it rests, then reads the tagline. 14–28 s: it settles on the yard. (A headless recording
has no address bar, so the one link is said, and it is on the title card.)

**Narration:**

> No login, no account, and nothing is sent anywhere: it all runs in the browser, and the export the teacher saves
> carries no names. Incidents are an icon and a counter, never an injury. Any teacher can run it from one link. Next,
> for regionals: [[FRED: one sentence, about 12 words]].

45 words fixed, about 57 with the regionals sentence, about 23 s.

[[FRED: the regionals sentence. The checklist's candidates: a second SI employee, so sales sells what operations
cannot deliver; a second class or school; a guide for classes outside business.]]

[[FRED: the district's guidance. If you have it in writing, "That fits my district's rule: students never log in to an
SI tool." (13 words) can replace the incidents sentence; there is not room for both.]]

## 8. Title card (3:50–4:00)

**Clip:** `08-title-card.mp4`, 10.0 s, from `docs/submission/title-card.html`: Reward the Pack; Fredric Shernoff ·
Jupiter High School; AP Business with Personal Finance · Presidential SI Challenge, Educator Category; the game,
https://fshernoff.github.io/sicompetition/ ; the code, https://github.com/fshernoff/sicompetition ; "Made with Claude
Code, the Codex CLI and GPT image; see the narrative's References."

**Narration:**

> Reward the Pack. Play it at the link on screen. I'm Fred Shernoff, Jupiter High School. Thank you.

18 words, about 7 s.

[[FRED: "Fred" or "Fredric" in the last line; the card says Fredric.]]

## Where the numbers come from

Every number in this script is from the runs of Oct 30, 2026, seed 1, and `npm run record` printed the same three
lines again on Nov 12, twice: after `g6-fixes` was merged and after `main` (G6 shipped, `2950afc`) was merged (the frames of the Nov 12 clips show the same figures):

- `npm run record` printed "You called 5 of 5." for segment 1, "You called 4 of 5. The GM accepted every booking on 4
  of 5 days, charged the premium rate, ran the floor with one staffer on 2 days, never had the dogs nap, averaged 12
  dogs per staffer, and had 3 incidents." for segment 3, and the check line "Weeks trained 24,000 · ε 0.10 ·
  evaluations 49 · stable · target met · 0.3 s" for segment 4.
- Round 1 on seed 1 (segment 1): every booking on 5 of 5 days, premium, one staffer on 4 days, no naps, 7 incidents,
  reputation 50 → 32, profit before the GM's bonus $5,393.00, paid to the GM $539.30 (the frames of
  `01-cold-open.mp4`; the teacher guide's "What Round 1 does on seed 1" says the same).
- Segment 3's plan (profit +$10, incidents −$10, the rest off) on seed 1: profit before the GM's bonus $4,935.00, paid
  to the GM $463.50, profit after $4,471.50, 3 incidents, reputation 50 → 39, 4 of 20 blocks over 15 dogs per staffer
  (the frames of `03-tool-tour.mp4`).

## Words

The product's words throughout (BRIEF section 1): the GM, "it"; the bonus plan; the weekly P&L; incidents; the crew;
Good Dog Daycare. The GM's bonus is dollars. Never "injury" except to say there is none, never "reward function". The
engine is named once, in segment 4, for the judges; the class never sees it.
