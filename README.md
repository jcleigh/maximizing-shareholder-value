# Maximizing Shareholder Value

A first-person FMV adventure disguised as a 1997 executive orientation tape. Talk to staff, compare the paperwork, and sign decisions that move Apex’s share price. The playable orientation covers Facilities, Purchasing, and Service Desk.

## Play locally

Run this from the repository root with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [the local game](http://127.0.0.1:8000/) and select **Start orientation**. The **Room testing** links open Facilities, Purchasing, Service Desk, or the basement IT detour directly.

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
- `tests/` contains the balance and personnel tests.

Run the tests with Node.js using its built-in test runner. There are no packages to install.

```sh
node --test
```

### FMV room standards

- Use Facilities and Marlene’s screens as the reference for buttons in every room. Match the placement, styling, and behavior of equivalent controls, especially Back to office, Playback, Transcript, and the VCR controls. Keep terminal styling appropriate to the room.
- Every character needs a subtle breathing and blinking idle at their office and in any shot that waits between videos. Stop the idle when dialogue starts or the character leaves, and honor reduced-motion preferences.
- Build between-video idles from a neutral frame in the actual dialogue clip, preferably near the cut. Use a blink from the same footage when available to keep the face, framing, and wardrobe consistent.
- Paul Keller stays deadpan and never smiles or smirks in stills or video. His performance can be dry and matter-of-fact. Use **Talk to Paul** for his hotspot.

## Distribute

Upload the **contents** of `dist/` to a static HTTPS host, keeping the folder structure intact. The game can live at the root or under a subdirectory. The host needs to serve `.mjs` files with a JavaScript MIME type.

Before sharing the URL, play through the hosted FMV build and check the conversation audio, captions, and handoffs between departments.
