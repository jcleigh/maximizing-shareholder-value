# Maximizing Shareholder Value

A workplace RPG disguised as a 1997 executive orientation tape. Walk through nine departments, talk to staff, read the paperwork, and try to get Apex's share price to **$31.50 or higher** by the earnings bell. The market rewards quick savings, and the next department may hand you the bill.

## Play locally

Run this from the repository root with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [the local game](http://127.0.0.1:8000/) in a desktop browser and select **Play training tape**.

| Key | Action |
| --- | --- |
| WASD or arrow keys | Walk |
| E | Read an assignment, speak to staff, open a file, use the decision terminal, or take the elevator |
| N | Open your case notes |
| Escape | Close the current panel, pause, or resume |

## How a quarter works

Each run draws new conditions for bids, staffing, and the market. Talk to staff and read at least one file in each department to unlock approval. Some options require a specific file. The ticker shows the immediate impact on the fictional **ASE (American Stock Exchange)**. Forecasts show costs that may come back later, including costs from overlapping cuts.

You can dismiss an employee on the spot by filing a classification and written reason. Payroll savings hit the ticker immediately. Vacancy costs and any lawsuit reserve appear later. There are also optional office interactions, which the earnings report records under **Other business**.

The earnings clock runs in the boardroom, including while you read. File your statement and go to the bell to close early. If the clock expires before you file, Investor Relations releases the standard statement.

## Add the soundtrack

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

Before sharing the URL, play through the hosted build once and confirm that controls, audio, promotions, and the closing earnings report work.
