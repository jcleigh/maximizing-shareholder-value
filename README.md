# Maximizing Shareholder Value

A first-person FMV adventure disguised as a 1997 executive orientation tape. Talk to staff, compare the paperwork, and sign decisions that move Apex’s share price. The playable orientation covers Facilities, Purchasing, and Service Desk.

## Play locally

Run this from the repository root with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [the local game](http://127.0.0.1:8000/) and select **Start orientation**. The main menu also has testing links for all three departments.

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

## Distribute

Upload the **contents** of `dist/` to a static HTTPS host, keeping the folder structure intact. The game can live at the root or under a subdirectory. The host needs to serve `.mjs` files with a JavaScript MIME type.

Before sharing the URL, play through the hosted FMV build and check the conversation audio, captions, and handoffs between departments.
