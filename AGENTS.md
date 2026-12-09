# Maximizing Shareholder Value

Use the [FMV room skill](.agents/skills/msv-fmv-room/SKILL.md) for campaign rooms, puzzles, dialogue, and return visits. The [README](README.md) covers local play and the shared 4:3 presentation standards.

## FMV production

- The campaign and both endings have FMV coverage. Build new scenes with still images and written dialogue first, then add footage, voice acting, and captions for the scenes approved for production.
- **Start orientation** and **Start full playtest** use existing FMV where available and stills with written dialogue for unfinished scenes. Keep campaign and playtest autosaves and manual saves separate. Room shortcuts use the same media and leave both playthroughs alone. Keep testing instructions out of the orientation script.
- Use Facilities as the interface reference. Keep controls consistent across rooms, reveal hotspot labels on hover or keyboard focus, and use first names for staff. Keep the player’s own office fully enclosed and windowless, with a door, phone, paperwork, and fax. Keep the corridor along the office wall windowless. Show the player’s chair in the entrance shot and orient the desk items toward it. Keep the space across the desk clear of chairs in the seated view.
- Open a dedicated computer view from each workstation and keep the exercise and approval in the same session. Use the existing Windows-style desktop or green-screen mainframe styling as appropriate. Keep physical records in their paper readers.
- Give every room an entrance shot and an **Enter** action that plays a short walk toward the doorway. Use the same camera angle on return visits and keep the hallway view empty if its occupant has departed. Save the player’s position at campaign entrances. Put conversations, records, and workstations on visible objects in the room. Use the game menu for persistent hints and notes.
- Use sentence case for player-facing choices, including dropdown labels built from save data. Show the stock price in earnings reports after decisions. Keep the case’s separate paper clues and the player’s notes available where they are needed.
- In the Boardroom finale, play June’s clips at their story cues and show the action panel at the bottom after playback. Let the credits advance automatically. The final card offers **Main menu**.

## Story and continuity

- **Apex Business Systems** is the company. **Program Services** is the internal department running the AI prototype. Use the company name in orientation, company letterhead, and the rollout ending. Introduce Program Services through internal records after Operations.
- Play the opening tour straight through Operations. In the player’s office, a disconnected call and return visit reveal the first layoff. The first departure is Marlene, Ken, or Sandra, depending on the run. A second discovery comes later, and layoffs continue through the final rooms.
- Every new contact gets a live first meeting. Subsequent vacancies use the established camera angle and leave the required clues in papers or terminal records. Vacant rooms offer their evidence and a return to the player’s office. Omit conversation replays there.
- Let the player work the current investigation’s leads in either order. Match records to the actual run. Apex weighs the work the player taught it and its projected savings. Routine work counts. Tune the later candidate lists and ranking at story checkpoints. Once recorded, a departure survives reloads and changes in lead order.
- Ground the first investigation in the player’s office. Start later investigations in the department the player just finished, and allow direct travel and evidence filing from either lead.
- Keep the first-person viewpoint unexplained at the reveal. Self-destruct stops future transfers and gives some displaced staff an offer to return. Continue puts the prototype in charge of Apex Business Systems. Preserve the consequences of the actual run in either ending.

## State and pacing

- Separate location from campaign progress. A return visit reads the recorded case and transfer. Only a new assignment opens an engine room and posts arrival costs. Preserve notes, signed decisions, evidence, departures, and quote history when resuming.
- Generate variable clues and answers from the same saved puzzle seed. A save without a seed uses the original clues. Check two seeds and a save-and-load cycle after changing a puzzle.
- The required route targets at least two hours for a first-time player. Measure it in playtests and use the results to add useful clues, deductions, and room interactions. Run the Node suite and verify the browser route when changing gameplay or presentation.
- The accepted [campaign plan](https://chatgpt.com/space/page_e17ce8e048b8819180cdd756df12286e), [storyboard](https://chatgpt.com/space/page_de19ddd442c88191baa15b1ca4692fad), and [milestones](https://chatgpt.com/space/page_b3cb864f0c9481918c6f7c656e353a8c) record the agreed room list and narrative.
