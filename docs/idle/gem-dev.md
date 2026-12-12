# Gemini idle sheets

- The arena, fighter picker, and size lineup render the effects painted into the idle WebP frames. The procedural aura layer and old frame offsets were removed. The picker and lineup redraw on sprite frame changes.
- All 30 fighters loop through frames 0–3 in order. Longer holds apply to Knight of Night (390 ms), Dragon King Black (400 ms), Hollow Knight (360 ms), Wraith Samurai (480 ms), Hell Mage (380 ms), Bone King (400 ms), Twin Fang Assassin (360 ms), Ghost Ship Captain (390 ms), and Night Healer (350 ms).
- The preview labels the frame at the requested time. The contact-sheet script samples all four frames for each fighter at their configured times.

Typecheck, production build, and the idle sheet cutter self-test passed. A runtime check covered frame order, the mirrored phase offset, and preview timer scheduling. The build emitted Vite’s chunk-size warning.
