# Handoff: Raider Nation Golf Club website and golf app

Written Dec 26, 2026, for someone who has never seen this work. This repo is public. Server details, where keys are kept and the test rig are in `HANDOFF.md` on the `handoff` branch of the private repo `bigdaveoc-jpg/raider-nation`. Never put keys, server details, member names, phone numbers, emails or scores in this repo.

## Read this first
- `main` IS the live site. A merge is live in 1 to 2 minutes (GitHub Pages).
- Nothing goes live without the owner's yes for that change. No alerts or messages to real members without it either.
- A club event is being scored today, Dec 26. Until the club president ends it in the app: no server restart, and don't open a group in the live scorecard (opening one writes to the event).
- Never test with real members, real rounds or real payments. Card processing changes are paused by the owner.

## What is live now
Everything up to pull request 45, main at `ad9ce50`.
- Home opens on the live event. Computers have a short folding menu, open events, a golf demo for visitors and a members area (45).
- Phone Home has the event picture edge to edge. Its buttons and places are as the owner wants them. Leave them.
- The guest QR code and "Pay with Zelle" on Home show for everyone, signed in or not.
- Golf app: event setup, one scorer per team, live leaderboard, closest to the pin, GPS and 3D hole maps, course editing.
- Betting, Raider Bucks and fantasy are hidden, not deleted (41). They may come back.
- Checked after 45 went live: the live files match, today's groups are as they were, no earlier score changed, and new scores kept arriving. Not checked on a real phone.

## Where things are
No build step and no framework: plain HTML, CSS and JavaScript.
- `index.html`: the site and club app. `live.js`: the live event on Home. `golftour.js`: the golf demo. `evsetup.js`: event setup. `chat.js`: Messages. `chapter.js`: talks to the club server. `clubhouse.js`, `tailgate.js`, `feed.js`: tee times, Tailgate, the feed.
- `scorecard/index.html`: the golf app and all scoring. Treat scoring code as off limits unless the task is scoring.
- `scorecard/courses/index.json` and `scorecard/courses/c/<id>.json`: courses. They are built by `tools/courses/build_courses.py` in the private repo. Change one course file at a time, because a full rebuild also changes other courses.
- `autoupdate.js`: open phones move to a new version only when the screen goes off, nothing is half typed and no score is waiting.

## Build, test, deploy, undo
1. **Change:** branch from `main`. If you edit a script, raise its `?v=` number wherever a page loads it, or phones keep the old one.
2. **See it:** `python3 -m http.server 8000` in this folder. Signing in and scoring need the test servers in the private repo.
3. **Test:** the private repo's `tools/test-rig` plays a full round on simulated phones while the site changes under them (`up.mjs`, 22 checks) and tests the one scorer lock (`lock.mjs`, 45 checks). Run both before anything that touches Home, events or the scorecard.
4. **Deploy:** get the owner's yes, then Squash and merge. Then open the live site and check it.
5. **Undo:** the Revert button on the merged pull request, then merge the revert.

If a change also needs new server code, the server goes first and the site second. Undo in the other order.

## Open pull requests here
| Pull request | State |
|---|---|
| 44 Randomize two-man teams | Finished and tested before 45 went live. Still merges cleanly with main, not retested on top of 45. Waits on the event ending and the server step. |
| 42 Word filter and report buttons | Draft. Tested earlier. Now conflicts with main in `index.html`, so merge main in and retest. |
| 46 Lake Powell National | Draft, unfinished. A test round over all 18 holes passes. The full round test has not had a clean run. Card figures below are unconfirmed. |
| 47 Golf demo scroll bar | Draft. Measured at five computer widths, no sideways scroll left. Full tests not run. |
| 48 This handoff | Words only. Nothing depends on it. |

## Open list, in order
1. **Randomize (44).** The owner has said yes to live, but only once the club president ends today's event in the app. Order: event ended, server step (it restarts the club server and needs the owner's own tap to start), merge 44, check the live site. If it can't go live in time, the agreed fallback is a draw by hand from the scores, changing nothing live. The rules are in the private handoff.
2. **Word filter and report buttons (42).** The owner said: "Wait for the round." Server half first (private repo pull request 17), then 42.
3. **Lake Powell National (46).** The owner's home course, and it must have the best data of any course. The course swapped its nines, so the old back nine is now the front. Pars, yards and maps are moved and all 18 holes traced from aerial photos. Still needed: **a photo of the current scorecard**, for the hole handicaps (2 and 3 look swapped against a 2019 card), the tee ratings, a possible sixth set of tees, and hole 7, where the traced line is about 21 yards shorter than the card. Never guess a number.
4. **Messages: shared inbox.** Not started. When a message goes to several club leaders and one of them answers, clear the unread alert for everyone it went to and show each of them the whole history, including what the others wrote. Where to look is in the private handoff.
5. **Events page: two buttons.** Not started. For a visitor, each event now has only "Join the club". The owner wants "Join the club" and "Sign up for the event", because a person doesn't need to be a member to play. Look at `evOpen` in `index.html`. Not decided: what the sign up asks for, who gets it, and how a guest pays. Ask before building.
6. **Golf demo scroll bar (47).** Small, ready to go in with the next change.
7. **App stores.** First iPhone and Android versions compile (private repo pull request 16). Nothing is submitted. Accounts, agreements, fees and the submit button are the owner's.
8. **Parked by the owner:** step counter, privacy page changes until they have read the page.

## How the owner likes it
Super simple, self explanatory, few words, no dead space, even and lined up, some depth. The Members page is the model. Not boxy, no pill shapes, not too many buttons. Show a before and after, and ask one yes or no question at a time.
