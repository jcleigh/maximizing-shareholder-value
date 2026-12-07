# Maximizing Shareholder Value

A first-person FMV adventure disguised as a 1997 executive orientation tape. Talk to staff, compare the paperwork, and sign decisions that move Apex’s share price. The opening tour ends in Operations. Afterward, the player’s office opens a campaign that continues through Training, HR Records, Account Services, Finance, and the Boardroom.

## Play locally

Run this from the repository root with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [the local game](http://127.0.0.1:8000/) and select **Start orientation**. **Continue campaign** resumes the last signed opening decision or the current investigation. The **Room testing** shortcuts have separate state. **Executive Office** uses sample opening decisions to jump straight to the first investigation.

Click people and objects in each office to talk, inspect records, or open the decision terminal. Use **My notes** to keep track of clues while you work.

## Legacy RPG rules

Each run draws new conditions for bids, staffing, and the market. Talk to staff and read at least one file in each department to unlock approval. Some options require a specific file. The ticker shows the immediate impact on the fictional **ASE (American Stock Exchange)**. Forecasts show costs that may come back later, including costs from overlapping cuts.

You can dismiss an employee on the spot by filing a classification and written reason. Payroll savings hit the ticker immediately. Vacancy costs and any lawsuit reserve appear later. There are also optional office interactions, which the earnings report records under **Other business**.

The earnings clock runs in the boardroom, including while you read. File your statement and go to the bell to close early. If the clock expires before you file, Investor Relations releases the standard statement.

## Legacy RPG soundtrack

Place the browser-ready music files in `dist/audio/` and list their exact filenames in `dist/audio/tracks.js`, in module order. For example:

```js
window.APEX_TRACKS = ["orientation.mp3", "workforce.mp3", "boardroom.mp3"];
```

A single track plays across all three modules. Tracks start after the player chooses **Play training tape** and loop during the module. Music and sound effects have separate volume controls. With an empty track list, the game still plays sound effects.

## Development

- `dist/` contains the game source and the files to publish. Serve this directory as-is.
- `tests/` covers balance, personnel decisions, and campaign departures and saves.

Run the tests with Node.js using its built-in test runner. There are no packages to install.

```sh
node --test
```

### FMV room standards

- Refer to characters by first name only. Use the same name in dialogue, captions, transcripts, hotspots, paperwork, terminal hints, accessibility labels, and visible props such as name badges.
- Use Facilities and Marlene’s screens as the reference for buttons in every room. Match the placement, styling, and behavior of equivalent controls, especially Back to office, Playback, Transcript, and the VCR controls. Keep terminal styling appropriate to the room.
- Use the first-person 4:3 stage, with quick cuts and a short entrance that establishes the room. Keep desks, props, clocks, signage, and window light consistent across the entrance, office, records, and dialogue shots. Align hotspots with the visible objects and reveal their labels on hover or keyboard focus.
- Use simulated natural voice performances, with synchronized English WebVTT captions and a transcript. Captions default to off and the player’s CC choice applies across rooms and reloads. A follow-up or single-clip conversation returns to the office when it ends, unless the story needs a specific next action.
- Every character needs a subtle breathing and blinking idle at their office and in any shot that waits between videos. Stop the idle when dialogue starts or the character leaves, and honor reduced-motion preferences.
- Build between-video idles from a neutral frame in the actual dialogue clip, preferably near the cut. Use a blink from the same footage when available to keep the face, framing, and wardrobe consistent.
- Paul stays deadpan and never smiles or smirks in stills or video. His performance can be dry and matter-of-fact. Use **Talk to Paul** for his hotspot.
- Give each department one hands-on puzzle that uses its records to unlock a better decision. Keep the notes accessible while reading the clues and using the terminal. Show the decision and its effect on the share price in the room’s earnings report.

### Add an FMV room

1. **Write the case first.** Start with the case in [`dist/cases.mjs`](dist/cases.mjs) if one exists. Draft the assignment, short dialogue and follow-up, two physical records, the puzzle answer, and the decision outcomes together. The shared terminal expects the staff conversation at source index `0` and the two records at `1` and `2`. Decision price changes, evidence requirements, and downstream consequences belong in the game data.
2. **Wire a playable pass before producing video.** Use Purchasing as the room configuration example in [`dist/fmv/departments.mjs`](dist/fmv/departments.mjs). Set the room media, document IDs, terminal labels, conversation, and hints. Use the shared office and records views and the conversation player’s written fallback. For a selection puzzle like Facilities or Purchasing, reuse `picker` and match `selectiveFlag` to the gated decision. Follow the existing `<document-id>-dialog` structure in [`dist/fmv/index.html`](dist/fmv/index.html) so each record opens separately and supports My notes. Set hotspot coordinates in [`dist/fmv/scene.css`](dist/fmv/scene.css).
3. **Connect the normal route and testing shortcut.** Give the chapter a URL `key` and the matching game `caseId`, then add it to the ordered FMV chapters in [`dist/fmv/facilities.mjs`](dist/fmv/facilities.mjs). Add a temporary link under **Room testing** in [`dist/index.html`](dist/index.html). Keep the shortcut out of orientation dialogue and transcripts.
4. **Finish the media.** Add the entrance MP4 and its poster, office and records stills, office idle, dialogue MP4s, matching posters and VTT files, and a footage-based conversation idle under [`dist/fmv/media/`](dist/fmv/media/). Use a shared filename stem for each dialogue MP4, JPG, and VTT. Check the in-game 4:3 crop before accepting the framing. If the room needs ambience, loop clean room tone continuously and stop it during voiced footage and when the player leaves.
5. **Play both routes.** Run `node --test`, then test from the room shortcut and by proceeding from the previous earnings report. Check the entrance and hover targets, dialogue and captions, notes, early terminal access, an incorrect answer and retry, and the signed decision and share-price report. Check full screen, a narrow viewport, and reduced motion. For a detour like basement IT, verify that leaving and returning preserves the original room’s notes, evidence, and pending choice.

#### Crossing into the next module

The FMV sequence maps chapter IDs to the engine’s ordered cases. Service Desk to Personnel crosses the first module boundary, where the engine resets its per-module case index. Use the shared **Continue** action so prior decisions and financial consequences carry forward. Check `startChapter()` and `nextStep()` when a room needs its own setup or hints.

#### Campaign and return visits

The opening tour hands its signed decisions and financial run to [the campaign player](dist/fmv/campaign.mjs). The [campaign state](dist/fmv/campaign-state.mjs) selects and records departures at story checkpoints. A return visit reads the recorded transfer. Only opening a new assignment creates an engine room and posts its arrival costs.

The post-Operations campaign has playable puzzles, investigations, and both endings. The new conversations use written dialogue pending filmed performances. The two-hour target still needs timed first-time playtests.

## Distribute

The GitHub Pages workflow publishes `dist/` on pushes to `main`.

Upload the **contents** of `dist/` to a static HTTPS host, keeping the folder structure intact. The game can live at the root or under a subdirectory. The host needs to serve `.mjs` files with a JavaScript MIME type.

Before sharing the URL, play through the hosted FMV build and check the conversation audio, captions, and handoffs between departments.
