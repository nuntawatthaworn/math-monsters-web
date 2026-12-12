# Idle effects: test report

**Evidence is defective, so no fighter can be passed.** In `p01.jpg`..`p10.jpg` the sprite is drawn in only one of the 6 columns per row, and only for #12..#23 (p05..p08). Everything else (#0..#11 in p01..p04, #24..#29 in p09/p10) shows an empty background in all 6 columns. The one visible frame per row is at t=330 (p05), t=1030 (p07, p08) or similar. It looks like the sheets/sprites were not loaded when the screenshot was taken (the dev should wait for the image `load` before the screenshot, or have the preview page signal ready).

Because of this, "effect changes between columns", "anchor follows the frame" and all timing requests (slower wings, slower sword, etc.) cannot be verified for any fighter. Per the brief, no evidence means FAIL. Notes from the single visible frame are given where there is one.

**Fix needed first:** re-shoot p01..p10 so that all 6 columns show the sprite, then re-test. Check `tools_anim/idle_preview.html` for the image-load wait.

## Results (28 fighters with a request)

- knight-of-night: FAIL - sprite not rendered in any column (p01 #1), shield aura and sword-arm speed unverifiable - fix the screenshot, then re-test
- dragon-king-black: FAIL - sprite not rendered (p01 #2), wing speed and flame at spear tip unverifiable - fix the screenshot
- crimson-warrior: FAIL - sprite not rendered (p02 #3), blade aura unverifiable - fix the screenshot
- night-reaper: FAIL - sprite not rendered (p02 #4), skull aura on head unverifiable - fix the screenshot
- hollow-knight: FAIL - sprite not rendered (p02 #5), cloak, sword flame, shoulder aura, no forward shift all unverifiable - fix the screenshot
- wraith-samurai: FAIL - sprite not rendered (p03 #6), sword slash range/speed and body aura unverifiable - fix the screenshot
- hell-mage: FAIL - sprite not rendered (p03 #7), hellfire on raised hand unverifiable - fix the screenshot
- abyss-lord: FAIL - sprite not rendered (p03 #8), wing motion, sword flame, body flames unverifiable - fix the screenshot
- bone-king: FAIL - sprite not rendered (p04 #9), orbiting bones unverifiable - fix the screenshot
- ice-queen: FAIL - sprite not rendered (p04 #10), snow/ice flakes and cold aura unverifiable - fix the screenshot
- thunder-lord: FAIL - sprite not rendered (p04 #11), lightning around body and sky bolt on raised hand unverifiable - fix the screenshot
- lava-fiend: FAIL - only t=330 drawn (p05 #12). Flames are visible on head, shoulders, knees, but they are small and look like the original art flames; the extra armor flames are not clearly more than before. No other column to confirm movement - make armor flames bigger and brighter (chest, back, thighs) and re-shoot all 6 columns
- shadow-summoner: FAIL - only t=330 drawn (p05 #13). Demon silhouette behind with violet glow is clearly visible and behind the sprite, face not covered (good). Cannot verify that it moves or grows when the hand is raised - re-shoot all columns
- storm-ranger: FAIL - only t=330 drawn (p05 #14). Two green skull fireballs are clearly visible left and right and do not cover the face (good). Cannot verify they float/move between frames - re-shoot all columns
- wolf-of-night: FAIL - only t=330 drawn (p06 #15). The green glow is a hard-edged flat disc behind the pair (looks like a sticker, not "aura surging around the body"); no visible rising or rushing streaks except 2 thin wisps at top right - add rising green streaks/particles around the body, soften the disc edge, and re-shoot all columns
- blood-moon-werewolf: FAIL - only t=330 drawn (p06 #16). Red cloud glow and a few thin wisps; wisps are faint, "blood aura floating up" is hard to notice - add more and larger rising red particles, brighter; re-shoot all columns
- black-crow-gunner: FAIL - only t=330 drawn (p06 #17). Gun sway is a timing change and cannot be judged from one frame; existing crows are visible - re-shoot all columns
- death-poet: FAIL - only t=1030 drawn (p07 #18). Eye glow is a tiny green smear and the music notes are very small and few (about 6, 10 px) - too faint for a child to notice; make eye glow larger and brighter, and notes 2-3x bigger and more numerous in a darker/purple-green color; re-shoot all columns
- shadowless-ninja: FAIL - only t=1030 drawn (p07 #19). Shadow aura (blue-violet disc) is visible, but the ghost copies are very dim and hard to read as ninjas, and the disc edge is hard - raise ghost copy alpha (peak) and offset them further from the body; re-shoot all columns to confirm fade in/out
- twin-fang-assassin: FAIL - only t=1030 drawn (p07 #20). Red flames at both blades are visible, but no "agile/fast" aura (speed lines, afterimages) is visible around the body - add speed streaks/afterimage trails behind the body; hand speed unverifiable; re-shoot all columns
- vampire-prince: FAIL - only t=1030 drawn (p08 #21). Bats are tiny (about 15-20 px) and there are about 14 of them, thin outline, hard to see; swarm not clearly bigger - enlarge each bat 2x, fill them brighter and add a denser swarm; re-shoot all columns
- spider-queen: FAIL - only t=1030 drawn (p08 #22). Large web behind the body is clearly visible, behind the sprite, face not covered (good). The fade faint/strong cannot be confirmed from one frame - re-shoot all columns
- ghost-ship-captain: FAIL - only t=1030 drawn (p08 #23). Blue sea-wave swirl at the feet and blue glow behind are visible (good). The wave motion cannot be confirmed; "moves too fast" timing unverifiable - re-shoot all columns
- poison-brewer: FAIL - sprite not rendered (p09 #24), poison bubbles unverifiable - fix the screenshot
- night-healer: FAIL - sprite not rendered (p09 #25), wing speed and gold aura unverifiable - fix the screenshot
- beast-tamer: FAIL - sprite not rendered (p09 #26), staff-head light unverifiable (tiger motion needs new art) - fix the screenshot
- star-seer: FAIL - sprite not rendered (p10 #28), orbiting cards (behind/in front) unverifiable - fix the screenshot
- dark-phoenix: FAIL - sprite not rendered (p10 #29), wing smoothness and sword aura unverifiable - fix the screenshot

(moon-blade #0 and demon-hunter #27 have no request; they are also blank in the shots, which should be fixed so that "keep as they are" can be checked.)

**Count: 0 PASS, 28 FAIL** (16 with no sprite at all, 12 with a single frame only). Cause for all: screenshots, not necessarily the code.
