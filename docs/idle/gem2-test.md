# Round 2 idle sheet retest

**8 PASS, 6 FAIL.** Checked all four frames of each 3200 × 800 WebP at preview scale against the dark preview background and reviewed the configured frame holds. Feet and body scale were consistent, with no visible green-screen remnants. The Wraith Samurai comparison uses the `before_codeoff/idle` snapshot because `round2_old` lacks its WebP.

| ID | Result | Reason | Better version on FAIL |
| --- | --- | --- | --- |
| hollow-knight | PASS | The cape lifts and settles, the blade flames flare, and the shoulders glow with the feet planted. | |
| abyss-lord | FAIL | The wings now have intermediate poses, but the sword and body flames look nearly static. | new |
| bone-king | PASS | Cape, aura, and staff move around the cyan eye flames as bones emerge in stages from the cracks and stay at ground level. | |
| ice-queen | PASS | Snowflakes and ice shards drift around a distinct cold ring. | |
| thunder-lord | PASS | Arcs shift around the body and the raised hand sends up a tapered, unclipped bolt. | |
| blood-moon-werewolf | FAIL | The torso stays steady, but sparse orange flickers replace the clearly visible rising blood-red aura. | old |
| black-crow-gunner | PASS | Both guns lift and settle together while the stance holds steady. | |
| shadowless-ninja | FAIL | The aura reads, but both copies appear at full strength together and break into fragments before a faint silhouette reads. | new |
| vampire-prince | PASS | The larger, brighter bat swarm is easy to read as it sweeps from above the shoulders to below the waist. | |
| night-healer | FAIL | The gold halo reads clearly, but the wings still jump from low to high and spend three frames near the top at 350 ms per frame. | new |
| beast-tamer | FAIL | The cat moves and the staff flares, but large patches of green hair are cut out in every frame. | old |
| star-seer | PASS | The moon, sun, and star cards move around the caster, passing behind her and across the foreground. | |
| dark-phoenix | PASS | The wings pass through intermediate poses on the way up and down, and the sword keeps its violet glow. | |
| wraith-samurai | FAIL | Both arms follow the hilt and the aura reads, but the blade points down-left in frame 1. | old (`before_codeoff/idle`) |
