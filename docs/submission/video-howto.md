# The video: how to record the voice and finish it

For Fred. The script is `docs/submission/video-script.md`; the screen clips are in `Temp/video/` after
`npm run build` and `npm run record` (01 to 04, 07 and the title card 08; 05 and 06 follow the evidence, Dec 5 to 8).
Only your voice is in the video: no student appears or is heard.

## 1. Record the narration

- **The room:** any quiet room. Close the door and windows, silence the phone, turn off a fan or a noisy heater if you
  can. Soft things (curtains, a couch, a coat over the chair) take the echo out of a bare classroom.
- **The microphone:** the Mac's own is fine; a USB microphone is better if you have one. Sit about a hand's span to a
  forearm's length from it (15 to 30 cm), a little to one side so your breath does not hit it.
- **QuickTime:** open QuickTime Player, then File → New Audio Recording. Click the small arrow beside the red button:
  pick the microphone, and Quality: Maximum. Speak a line and watch the level bar: it should move well into the middle
  and never fill.
- **One file per segment,** named like its clip: `01-cold-open.m4a`, `02-opening-yard.m4a`, `03-tool-tour.m4a`,
  `04-behind-the-curtain.m4a`, `05-team-plans.m4a`, `06-evidence.m4a`, `07-safety.m4a`, `08-title-card.m4a`. Press
  record, wait a second, read the segment's narration at an easy pace, wait a second, stop, then File → Save.
- **Check each take** by playing it beside its clip: it should end before the clip does (the script's word counts
  leave a few seconds in every segment). Re-record any take you do not like; only the last one counts.

## 2. Finish it: two ways

### A. Edit it yourself in iMovie

1. iMovie → Create New → Movie. Import the eight MP4 clips and your eight audio files (File → Import Media).
2. Drag the clips onto the timeline in order, 01 to 08.
3. Drag each audio file under its clip, its start at the clip's start (the script says where a line should land, for
   example "Four of five" on the scorecard). Turn the clips' own volume to zero: they are silent anyway.
4. Trim a clip only at a still moment (the end of a hold), never in the middle of the week. Keep the whole under 4:00:
   the script's cut is 3:57.
5. File → Share → File: Resolution 1080p, Quality High, Compress Better Quality. Check the file: under 4:00, under
   300 MB, 1920 x 1080.

### B. Hand the audio to Claude

Put the eight audio files in `Temp/video/voice/` with the names above and ask a thread in this repo to assemble the
cut. Claude lays each narration over its clip from the clip's start (or at the offsets you give), evens the loudness
of the eight takes, joins the clips in order into `Temp/video/reward-the-pack.mp4` (H.264 and AAC), and checks it
before you see it: under 4:00, under 300 MB, horizontal 1920 x 1080, the voice present in every segment, and a frame
from every segment looked at. You watch it and approve it; if Claude assembled it, the narrative's References say so
(the checklist: whoever edits is credited).

## 3. Upload it

The rules name no host and ask only for a link with no password, uploaded before the submission is completed. Until
SI.Challenge@doe.gov answers the open question about unlisted YouTube links (checklist section 0), a Public or
Unlisted YouTube video, or a file shared as "anyone with the link can view", all fit the rule as written.

On YouTube: Create → Upload video, choose the file; title "Reward the Pack"; in the description, the game
(https://fshernoff.github.io/sicompetition/) and the code (https://github.com/fshernoff/sicompetition); audience
"No, it's not made for kids" (it is for the judges); visibility Public or Unlisted, never Private. Copy the link.

## 4. Test the link

The rules put this on the team: test the link "on several different types of computers". Open it signed out, in a
private window, on the Mac, a Chromebook, a Windows machine and a phone. Each time: it plays with no sign-in or
password, the sound works, 1080p is offered, and it plays to the end. Then put the link on the PDF's title page and in
the portal's "URL for video", and tick the boxes in `docs/submission-checklist.md` section 4.

After the submission deadline (Dec 23, 5:00 p.m. ET) the video does not change: editing it disqualifies.
