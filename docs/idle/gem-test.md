# Gemini idle sheet test report

**28 graded · 15 PASS · 13 FAIL.** Typecheck and production build passed via `npm.cmd`. Vite emitted a chunk-size warning.

I opened all ten [browser contact sheets](fx-shots/) and checked the source WebP frames and character references. The supplied screenshot command stalled, so I used Playwright with the script's rendering and capture logic to refresh the JPEGs. Timing judgments use the configured frame holds and the four-frame sequence. Moon Blade and Demon Hunter had no owner request.

| Fighter | Result | Observation |
| --- | --- | --- |
| knight-of-night | PASS | Red fire shifts around the shield. The sword arm stays steady at 390 ms per frame. |
| dragon-king-black | PASS | The wings rise and settle at 400 ms per frame. Flame flickers at the spear tip. |
| crimson-warrior | PASS | Bright orange flames extend along the blade and vary across frames. |
| night-reaper | PASS | A distinct violet skull floats beside and above the hood. |
| hollow-knight | FAIL | **New art.** The feet stay planted and the shoulders glow, but the cape and blade flames change too little to read clearly at preview size. The sword hold is 360 ms. |
| wraith-samurai | PASS | The blade travels through a short forward arc and stays above horizontal. The body aura is clear at the 480 ms hold. |
| hell-mage | PASS | Purple fire grows as the palm rises, with a 380 ms hold. |
| abyss-lord | FAIL | **New art.** Body and sword flames are visible, but the wings snap between two main poses and the sword flame barely changes. |
| bone-king | FAIL | **New art.** At 400 ms per frame, the long bones stay nearly fixed and the skulls jump between opposite positions with no intermediate travel. |
| ice-queen | FAIL | **New art.** Ice shards read clearly, but the snow is hard to see and the cold glow mostly reads as part of the cape. |
| thunder-lord | FAIL | **New art.** The traveling arcs and raised-hand strike are visible. The large bolt in frame 2 ends in a flat cut already present in the WebP. |
| lava-fiend | PASS | Flames are visible on the shoulders, gauntlets and waist armor. |
| shadow-summoner | PASS | The demon silhouette behind the caster expands on the raised-hand frame. |
| storm-ranger | PASS | Two green flaming skulls float on either side at changing heights. |
| wolf-of-night | PASS | Green wisps flare around the fighter, separate from the spectral wolf. |
| blood-moon-werewolf | FAIL | **New art.** Red flames surround the fighter, but the upper body drops abruptly in frames 1–2 and snaps back in frame 3 while the feet stay planted. |
| black-crow-gunner | FAIL | **New art.** The crows flap while the barrels stay essentially fixed at the 280 ms hold. Timing cannot supply the missing gun motion. |
| death-poet | PASS | The eye flame changes shape and skull notes drift around the violinist. |
| shadowless-ninja | FAIL | **New art.** The shadow aura and copies are visible, but both copies disappear at once from frame 2 to 3. The sequence lacks a visible fade out. |
| twin-fang-assassin | PASS | The hands hold steady at 360 ms per frame while bright slash trails convey speed. |
| vampire-prince | FAIL | **New art.** The swarm is larger, but the dark bat silhouettes are hard to distinguish from the preview background. |
| spider-queen | PASS | The web pulses from faint to bright behind the queen and leaves her face readable. |
| ghost-ship-captain | PASS | The wave curls around the boots and recedes at 390 ms per frame. |
| poison-brewer | PASS | Floating green bubbles visibly burst into droplets. |
| night-healer | FAIL | **New art.** The golden wing color reads clearly, but there is little separate aura. The wings snap from low to high and stay high for three frames at the 350 ms hold. |
| beast-tamer | FAIL | **New art.** The staff head flashes as requested. The cat holds the same pose across all four frames. |
| star-seer | FAIL | **New art.** Cards are visible in front and behind, but mostly hold their slots and swap markings. No card visibly travels around the caster. |
| dark-phoenix | FAIL | **New art.** Violet sword aura is visible. The wings alternate between low and raised poses without a clear intermediate, so the flap still snaps. |
