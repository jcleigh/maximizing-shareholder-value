# Maximizing Shareholder Value

A first-person FMV adventure disguised as a 1997 executive orientation tape. Talk to staff, compare the paperwork, and sign decisions that move Apex’s share price. The opening tour ends in Operations. Afterward, the player’s office opens a campaign that continues through Training, HR Records, Account Services, Finance, and the Boardroom.

## Play locally

Run this from the repository root with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [the local game](http://127.0.0.1:8000/) and choose **Start orientation** to play. Select **π** in the lower-right corner to reveal **Room testing**. **Start full playtest** runs the same campaign in a separate save slot. Both play existing footage and use stills and written dialogue for unfinished scenes. Room shortcuts follow the campaign order, with IT after Service Desk and HR Records after Training. Later shortcuts use sample decisions through the preceding rooms. **Boardroom** starts before its puzzle, **Boardroom finale** starts at the reveal, and **Credits** opens the final card.

Use **Continue campaign** from the main menu to resume the autosave. **Save game** in the game menu offers four manual slots, each with a scene thumbnail and the local save date and time. Overwriting an occupied slot requires confirmation. **Load game** in the game menu and **Load saved game** on the main menu open the slot picker. An earlier manual save appears in Slot 1.

Saves live in the current browser on this site’s address and preserve clues, notes, verified puzzles, decisions, and story progress. Playback starts from the scene rather than the saved video timestamp. Campaign and playtest saves stay separate, and room shortcuts leave them alone.

New runs can vary the Facilities tags, Purchasing bins, IT ports, Personnel schedule, Operations shipment labels, and Training order. Read the records for the current run. Saving and loading preserves the clue assignments.

Click people and objects in each office to talk, inspect records, or open the decision terminal. Use **My notes** to keep track of clues while you work.

## Legacy RPG rules

These rules describe the original RPG engine. The public main menu opens the FMV campaign.

Each run draws new conditions for bids, staffing, and the market. Talk to staff and read at least one file in each department to unlock approval. Some options require a specific file. The ticker shows the immediate impact on the fictional **ASE (American Stock Exchange)**. Forecasts show costs that may come back later, including costs from overlapping cuts.

You can dismiss an employee on the spot by filing a classification and written reason. Payroll savings hit the ticker immediately. Vacancy costs and any lawsuit reserve appear later. There are also optional office interactions, which the earnings report records under **Other business**.

The earnings clock runs in the boardroom, including while you read. File your statement and go to the bell to close early. If the clock expires before you file, Investor Relations releases the standard statement.

## Legacy RPG soundtrack

Place the browser-ready music files in `dist/audio/` and list their exact filenames in `dist/audio/tracks.js`, in module order. For example:

```js
window.APEX_TRACKS = ["orientation.mp3", "workforce.mp3", "boardroom.mp3"];
```

The legacy player cycles through the list by module. A one-track list uses that track for all three modules. Tracks start after the player chooses **Play training tape** and loop during the module. Music and sound effects have separate volume controls. With an empty track list, the game still plays sound effects.

## Development

- `dist/` contains the game source and the files to publish. Serve this directory as-is.
- `tests/` covers balance, personnel decisions, campaign departures and endings, save compatibility, seeded clues, and the media files the FMV player expects.

Run the tests with Node.js using its built-in test runner. There are no packages to install.

```sh
node --test
```

Use a browser to verify playback and progression. For a quick pass with written dialogue, open [the still-and-text playtest](http://127.0.0.1:8000/fmv/?orientation=1&presentation=static). For the FMV pass, start with **Start full playtest** and use room shortcuts to check specific scenes. Check both desktop and narrow layouts.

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
5. **Finish the media in the later pass.** Add the entrance MP4 and its poster, office idle, dialogue MP4s, matching posters and VTT files, and a footage-based conversation idle under [`dist/fmv/media/`](dist/fmv/media/). Use a shared filename stem for each dialogue MP4, JPG, and VTT. Check the 4:3 crop, captions, reduced motion, and automatic return. If the room needs ambience, loop clean room tone and stop it during voiced footage and when the player leaves.

#### Crossing into the next module

The FMV sequence maps chapter IDs to the engine’s ordered cases. Service Desk to Personnel crosses the first module boundary, where the engine resets its per-module case index. Use the shared **Continue** action so prior decisions and financial consequences carry forward. Check `startChapter()` and `nextStep()` when a room needs its own setup or hints.

#### Campaign and return visits

The opening tour hands its signed decisions and financial run to [the campaign player](dist/fmv/campaign.mjs). The [campaign state](dist/fmv/campaign-state.mjs) selects and records departures at story checkpoints. A return visit reads the recorded transfer. Only opening a new assignment creates an engine room and posts its arrival costs.

Training, Account Services, Finance, and the Boardroom have filmed conversations and written dialogue. The Boardroom finale plays June’s clips at their story cues, then shows the next action at the bottom. Both endings have a “Where are they now?” sequence. Timed first-time playtests are still needed to measure the two-hour target.

## Distribute

In **Settings → Pages**, select **GitHub Actions** as the publishing source. The [Pages workflow](.github/workflows/pages.yml) publishes `dist/` on pushes to `main`. Merge the release branch into `main` to publish that version of the game.

Upload the **contents** of `dist/` to a static HTTPS host, keeping the folder structure intact. The game can live at the root or under a subdirectory. The host needs to serve `.mjs` files with a JavaScript MIME type.

Before sharing the URL, play through the hosted FMV build and check the conversation audio, captions, and handoffs between departments.

## License

© 2026 Jordan Cleigh. All rights reserved. See the [game license](LICENSE). The bundled [VT323 font license](dist/fmv/fonts/VT323-OFL.txt) applies to the font.
