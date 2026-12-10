# Maximizing Shareholder Value

A first-person FMV adventure disguised as a 1997 executive orientation tape. You’re Apex Business Systems’ newest executive. Talk to staff, compare the paperwork, and sign decisions that move the company’s share price. When a colleague’s extension goes dead, follow the paper trail through Apex’s offices.

## Play locally

Run this from the repository root with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open the game and choose **Start orientation**. [Play locally](http://127.0.0.1:8000/)

### Controls and saves

- Hover over a person or object, or tab to it, to reveal what you can interact with. Use **My notes** to track clues across rooms. The earnings report shows the share price after each decision.
- Use **CC** during a video to toggle captions for the entire game. The game keeps your preference across rooms and visits.
- **Continue campaign** resumes your autosave. **Save game** offers four manual slots with thumbnails and timestamps. **Load game** in the game menu and **Load saved game** on the main menu open the same slots. Confirm before overwriting a slot. A manual save from an earlier build appears in Slot 1.

Saves belong to the current browser and site address. They preserve progress, decisions, notes, and clue assignments. Videos restart from the beginning of the saved scene. Several puzzles vary between new campaigns, so use the records from your current run.

## Development

- `dist/` contains the game source and the files to publish. Serve this directory as-is.
- `tests/` covers balance, personnel decisions, campaign departures and endings, save compatibility, seeded clues, and the media files the FMV player expects.

Run the tests with Node.js using its built-in test runner. There are no packages to install.

```sh
node --test
```

Reveal **π** by hovering over the lower-right corner of the main-menu image or by tabbing to it. It opens **Room testing**, with shortcuts and a full playtest. The full playtest uses the same FMV and keeps its autosave and manual slots separate from the main campaign. Shortcuts leave both playthroughs alone.

Check playback and progression in both desktop and narrow layouts. The still-and-text route is available for quick gameplay checks. [Start the still-and-text playtest](http://127.0.0.1:8000/fmv/?orientation=1&presentation=static)

1. Open and close **Room testing** with **π**. The main title and controls stay in place.
2. Read a room’s records, try an incorrect answer, and solve the puzzle. Save and load to check that the clue assignments and notes still match.
3. Follow Sandra’s outage through IT and back. **Enter IT** starts the walk, and Sandra’s return clip plays before the Service Desk decision resumes. Check that CC stays enabled across clips if you turn it on.
4. Use **Boardroom finale** to check both endings. June’s clips play before the action panels appear. **Run Apex** leads from the CEO suite to the five-second **The End** hold. After the character epilogues, the attributions roll into **Thank you for playing!**, then **Main menu** appears.

### FMV room standards

- Build new scenes with still images and written dialogue first. Play existing footage in both the campaign and the full playtest, and keep the written route available when adding media.
- Refer to characters by first name only. Use the same name in dialogue, captions, transcripts, hotspots, paperwork, terminal hints, accessibility labels, and visible props such as name badges.
- Use Facilities and Marlene’s screens as the reference for buttons in every room. Match the placement, styling, and behavior of equivalent controls, especially Back to office, Playback, Transcript, and the VCR controls. Keep terminal styling appropriate to the room.
- Use the first-person 4:3 stage, with quick cuts and a short entrance that establishes the room. Keep desks, props, clocks, signage, and window light consistent across the entrance, office, records, and dialogue shots. Align hotspots with the visible objects and reveal their labels on hover or keyboard focus.
- Give every room an **Enter** action on a wide approach shot, including on return visits. Vary the camera angle and show enough of the hall or room to establish what makes that department distinct. Match door leaves to their openings. For later campaign rooms, name the still `<room>-entry.jpg` under `dist/fmv/media/campaign/`. When a departure changes what the player can see from the hall, use `<room>-vacant-entry.jpg` from the same angle with the chair empty.
- Use simulated natural voice performances, with synchronized English WebVTT captions and a transcript. Captions default to off and the player’s CC choice applies across rooms and reloads. A follow-up or single-clip conversation returns to the office when it ends, unless the story needs a specific next action.
- Every character needs a subtle breathing and blinking idle at their office and in any shot that waits between videos. Stop the idle when dialogue starts or the character leaves, and honor reduced-motion preferences.
- Build between-video idles from a neutral frame in the actual dialogue clip, preferably near the cut. Use a blink from the same footage when available to keep the face, framing, and wardrobe consistent.
- Paul stays deadpan and never smiles or smirks in stills or video. His performance can be dry and matter-of-fact. Use **Talk to Paul** for his hotspot.
- Give each department one hands-on puzzle that uses its records to unlock a better decision. Derive variable records and answers from the run’s puzzle seed, and keep the original clues for saves without a seed. Keep the notes accessible while reading the clues and using the terminal. Show the decision and its effect on the share price in the room’s earnings report.

### Add an FMV room

1. **Write the case first.** Start with the case in [`dist/cases.mjs`](dist/cases.mjs) if one exists. Draft the assignment, short dialogue and follow-up, two physical records, the puzzle answer, and the decision outcomes together. The shared terminal expects the staff conversation at source index `0` and the two records at `1` and `2`. Decision price changes, evidence requirements, and downstream consequences belong in the game data.
2. **Wire a playable pass before producing video.** Use Purchasing as the room configuration example in [`dist/fmv/departments.mjs`](dist/fmv/departments.mjs). Set the room media, document IDs, terminal labels, conversation, and hints. Use the shared office and records views and the conversation player’s written fallback. For a selection puzzle like Facilities or Purchasing, reuse `picker` and match `selectiveFlag` to the gated decision. Follow the existing `<document-id>-dialog` structure in [`dist/fmv/index.html`](dist/fmv/index.html) so each record opens separately and supports My notes. Set hotspot coordinates in [`dist/fmv/scene.css`](dist/fmv/scene.css).
3. **Connect the normal route and testing shortcut.** Give the chapter a URL `key` and the matching game `caseId`, then add it to the ordered FMV chapters in [`dist/fmv/facilities.mjs`](dist/fmv/facilities.mjs). Add a temporary link under **Room testing** in [`dist/index.html`](dist/index.html). Keep the shortcut out of orientation dialogue and transcripts.
4. **Test the room in the full playtest.** Run `node --test`, then test from the shortcut and by advancing from the previous earnings report. Verify the available footage or written dialogue, notes, a wrong answer and retry, the signed decision, and the handoff. Check full screen and a narrow viewport. For a detour like basement IT, verify that loading and returning preserve the original room’s notes, evidence, and pending choice.
5. **Finish the media in the later pass.** Add the entrance still, office idle, dialogue MP4s, matching posters and VTT files, and a footage-based conversation idle under [`dist/fmv/media/`](dist/fmv/media/). Campaign entrances use the walk effect on a still. Give an entrance video a poster when using one. Use a shared filename stem for each dialogue MP4, JPG, and VTT. Check the 4:3 crop, captions, reduced motion, and automatic return. If the room needs ambience, loop clean room tone and stop it during voiced footage and when the player leaves.

#### Crossing into the next module

The FMV sequence maps chapter IDs to the engine’s ordered cases. Service Desk to Personnel crosses the first module boundary, where the engine resets its per-module case index. Use the shared **Continue** action so prior decisions and financial consequences carry forward. Check `startChapter()` and `nextStep()` when a room needs its own setup or hints.

#### Campaign and return visits

The opening tour hands its signed decisions and financial run to the campaign player. Story checkpoints select and record departures from prior assignments. A return visit uses the saved transfer and keeps the evidence on the desk. After the player reads and closes that evidence, the next actions appear along the bottom. Only opening a new assignment creates an engine room and posts its arrival costs. [Campaign player](dist/fmv/campaign.mjs) · [Campaign state](dist/fmv/campaign-state.mjs)

## Deploy

In **Settings → Pages**, select **GitHub Actions** as the publishing source. The workflow publishes `dist/` on pushes to `main`. You can also run it manually from **Actions**. [Pages workflow](.github/workflows/pages.yml)

Upload the **contents** of `dist/` to a static HTTPS host, keeping the folder structure intact. The game can live at the root or under a subdirectory. The host needs to serve `.mjs` files with a JavaScript MIME type.

Before sharing the URL, check the hosted build in a fresh browser profile. Verify orientation audio, captions, autosave and manual load, the Service Desk detour through IT, and both endings.

## Credits

Created by Jordan Cleigh with OpenAI Codex and Google Flow.

## License

© 2026 Jordan Cleigh. All rights reserved. The bundled VT323 font is available under the SIL Open Font License 1.1. [Game license](LICENSE) · [VT323 license](dist/fmv/fonts/VT323-OFL.txt)
