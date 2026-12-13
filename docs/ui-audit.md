# UI audit, Dec 13 2026

Four reviewers used the live site as real job seekers, each from a different point of view:

- **New VA:** a fresh graduate, phone only, looking for her first VA job, nervous about scams.
- **Experienced VA:** applies to 10 to 20 posts a week on a laptop and phone.
- **CS student:** a 3rd-year student looking for a summer 2027 OJT, who checks the site daily between classes.
- **Design-minded IT student:** freelances front-end and hunts for both kinds of jobs.

Below is what they agreed on, then the work split into one commit per day. P1 must be done, P2 should be done, P3 is nice to have. Effort is S (small), M (medium) or L (large).

## What came up more than once

1. **The jobs are about two screens down on a phone.**
   - VA Garden: the hero is about 900 to 1,300px tall. The first card is at about 1,575px.
   - Radar: the overview tiles push the first card to about 1,600 to 1,800px.
   - All four reviewers said this.
2. **Undo is missing, so a mistaken tap can lose information.**
   - On both pages, un-marking "Applied" removes the card and erases the applied date, with no way back.
   - On the Radar, the badge message shows up behind the open job sheet, where you can't see it.
3. **Pay is hard to read.**
   - VA cards show one USD hourly figure even when the post gives a range or a monthly peso amount.
   - Filipino VAs think in pesos per month.
4. **Too much decoration in the VA Garden.**
   - About 41 animations run at once: petals, hearts, sparkles, trees and two blinking cursors.
   - The dog's first line starts out empty because it types itself out.
5. **Hover, tap and focus feedback is missing on the Radar.**
   - Keyboard focus turns round buttons into rounded rectangles. Confirmed at `globals.css` line 74, where `border-radius: 12px` overrides each button's own rounding.
   - Many controls have no hover or press effect at all.
6. **Some text is hard to read and some tap targets are too small.**
   - White text on the VA pink `--hot` is about 3.5:1, below the readable minimum.
   - `--label-2` on the Radar is about 3.6:1.
   - Several Radar controls are 36px or smaller. "My list" and "Sync boards" are about 20px tall.
7. **Tracking is flat.** "My jobs" doesn't group jobs by status or show when you applied. There are no notes and no follow-up date.

## Bugs

- **VA job sheet doesn't reopen.** The experienced-VA reviewer reports that after closing a job, tapping the same card doesn't open it again. I couldn't confirm it: the pane was hidden during the test, and the code relies on the dialog's `close` event. Check on a real phone first.
- **Radar "New" count often shows 0.** It counts jobs added since the last browser session, so a quick look between classes sets "New" back to 0.
- **Radar warns too late about an old board sync.** It looks at the newest sync of any board. Prosple was 9 days stale without a warning.
- **Duplicate OnlineJobs.ph posts.** Some posts appear twice, for example ids 1773286 and 1769670.
- **Badge message is hidden.** It appears behind the open job sheet.
- **Save and Applied replace each other on VA cards.** Tapping "I applied" makes "Saved" look like it was removed.
- **The VA page is 2.67 MB to load.** It sends every job's full description up front, which is slow on a cheap phone.

## Commit queue (one a day)

### Week 1: fixes and quick wins

| # | Commit | Page | P | Effort |
|---|---|---|---|---|
| 1 | Keep each button's own rounding when focused by keyboard (`globals.css`) | both | P1 | S |
| 2 | Fix the VA job sheet not reopening after Close (confirm on a phone first) | VA | P1 | S |
| 3 | Show Undo for every change that removes a card, on both pages; make the Radar badge message visible over the sheet | both | P1 | S |
| 4 | Readable contrast: white on `--hot-deep`, darker `--label-2`, darker blue for small links | both | P1 | S |
| 5 | Remove the endless glow on "closing soon" cards; use a plain chip instead | Radar | P1 | S |
| 6 | Make "New" mean added in the last day, not since the last visit, and show new counts on the tabs | Radar | P1 | S |
| 7 | Show the dog's first line straight away; change lines only when she taps the dog | VA | P2 | S |

### Week 2: show the jobs sooner

| # | Commit | Page | P | Effort |
|---|---|---|---|---|
| 8 | Shorter VA hero; put the search above the dog; cut petals, hearts and the second cursor | VA | P1 | S |
| 9 | Smaller hero on later visits, with a "Jump to jobs" link | VA | P1 | M |
| 10 | Phone layout: replace the overview tiles with one line ("N new, M closing this week") and move streak and progress into Mine | Radar | P1 | M |
| 11 | Match the top pick to the open tab; stop listing the same jobs twice | Radar | P1 | S |
| 12 | Shorter VA tab names so they fit on a phone; drop "My jobs" from the tabs, since the header button opens it | VA | P2 | S |
| 13 | Move Search now, Sync boards and the VA Garden link into one menu | Radar | P2 | S |

### Week 3: better cards and job sheets

| # | Commit | Page | P | Effort |
|---|---|---|---|---|
| 14 | Show pay honestly: the range from the post, plus about ₱X a month | VA | P1 | M |
| 15 | VA card order: title, then pay, type and posted date, then the site it's from; posts older than 14 days turn amber | VA | P1 | S |
| 16 | "Pwede sa beginner" chip; push Senior, Manager and Elite roles lower by default | VA | P1 | M |
| 17 | Job sheet order: pay, then a red-flags box, then the description, then the tracker. The Apply button names the site it opens | VA | P1 | S |
| 18 | Merge repeated posts (same title and same opening text) and keep the newest | VA | P2 | M |
| 19 | Next and Previous buttons inside the job sheet, plus arrow keys | both | P1 | M |
| 20 | "May be closed" chip on Radar posts older than about 45 days with no deadline | Radar | P2 | S |

### Week 4: filters and tracking

| # | Commit | Page | P | Effort |
|---|---|---|---|---|
| 21 | "More filters": Newest first, Day or Night shift, Hide applied, Posted within | VA | P1 | M |
| 22 | Search matches each word separately; tab counts follow the search; show "62 jobs for X" | both | P2 | S |
| 23 | My jobs grouped by Saved, Applied and Interview, with "Applied Dec 13" | both | P2 | S |
| 24 | Notes and a follow-up date in the job sheet | Radar | P2 | M |
| 25 | Remove the streak, badges and emojis; keep the weekly goal ring | Radar | P2 | S |
| 26 | Smaller VA page: load each description when the job is opened | VA | P1 | M |

### Week 5: motion and polish

| # | Commit | Page | P | Effort |
|---|---|---|---|---|
| 27 | Hover and press effects on chips, rows, links and the − / + buttons; tap targets at least 44px | Radar | P2 | S |
| 28 | Closing animation for both job sheets; the dark background fades out | both | P2 | M |
| 29 | Sliding highlight on the Radar tabs | Radar | P2 | M |
| 30 | Loading screen for the Radar like the VA one; VA loading screen pulses its opacity only | both | P1 | M |
| 31 | Turn off the remaining VA motion when the phone asks for reduced motion; cards animate in on first load only | VA | P2 | S |
| 32 | Quick fade when filters change the list | both | P3 | M |
| 33 | Add to Home Screen support for the Radar | Radar | P2 | S |

## Suggested but left out for now

- **Daily email or push alerts.** These need an email or push service. Revisit after #33.
- **A "trusted company" filter.** Very few VA posts have the trusted mark today, so first find out why.
- **Keyboard shortcuts (`/`, `j`, `k`, `s`, `a`).** Wait until Next and Previous (#19) are in.
- **Keeping the search, tab and open job in the web address.** Useful for sharing a post. Wait until the job sheet changes are in.
- **Renaming the VA tabs by task (Admin, Customer service, Social media, Tech).** First fix how jobs are sorted into tabs: one reviewer found "Senior Accountant" under Tech.
