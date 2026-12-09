---
name: msv-fmv-room
description: Build or revise playable rooms, puzzles, written dialogue, and return visits for the Maximizing Shareholder Value FMV campaign.
---

# Build an FMV room

Read the repository's [AGENTS.md](../../../AGENTS.md) for the current production pass and story rules. Use the [room standards](../../../README.md#fmv-room-standards) for presentation and the linked storyboard for the room's purpose.

1. **Write the scene and playable evidence together.** Define what the person does, what the player can learn from the first conversation and follow-up, which two records support the puzzle, what feedback a wrong answer gives, and what changes after the decision. Use names, layout, and props the player can recognize on a return visit.
2. **Implement the still-and-text route first.** Stage the first-person stills in the 4:3 frame. Give each relevant prop an aligned hotspot and put longer records in separate readable views. Keep the conversation, puzzle, earnings report, and handoff playable without waiting on media assets.
3. **Use the existing game engine.** For the opening tour, look at [departments.mjs](../../../dist/fmv/departments.mjs) and [facilities.mjs](../../../dist/fmv/facilities.mjs). For the later campaign, look at [campaign-content.mjs](../../../dist/fmv/campaign-content.mjs), [campaign.mjs](../../../dist/fmv/campaign.mjs), and [campaign-state.mjs](../../../dist/fmv/campaign-state.mjs). Keep decisions and price effects in the existing case data where practical. A shortcut must not overwrite either campaign save.
4. **Verify a normal run and the return.** Run `node --test`. Use the still-and-text route to inspect records, retry a wrong answer, sign, save, and resume. Check hover, keyboard focus, notes, and the mobile 4:3 frame. For a vacancy, check that the correct record survives and that revisiting the room preserves the signed work and the share price.

Use [puzzle-clues.mjs](../../../dist/fmv/puzzle-clues.mjs) for seeded variations. Generate the record and its validator from the same data, preserve the original clues for saves without a puzzle seed, and check that existing recorded dialogue still fits.

When adding media, use the stills as shot references and preserve framing and props. Use Facilities as the controls reference, natural voice performances, and synced English WebVTT matching the spoken words. Keep global CC persistent, and use footage-based breathing and blinking between clips when footage is available. Verify both the text route and the FMV route, including the next player action.
