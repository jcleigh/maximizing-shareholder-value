import { WIDTH, HEIGHT, nearestStation } from "./game.mjs";

const context = document.querySelector("#arena").getContext("2d");
const background = document.createElement("canvas");
background.width = WIDTH;
background.height = HEIGHT;
const backdrop = background.getContext("2d");
let currentRoom;
let currentTermination;

function rectangle(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function caption(c, text, x, y, color = "#f5e5be", font = "bold 14px monospace") {
  c.fillStyle = color;
  c.font = font;
  c.fillText(text, x, y);
}

function oval(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  c.fill();
}

function desk(c, x, y, w, h) {
  rectangle(c, x + 4, y + 7, w + 7, h + 5, "#172c2980");
  rectangle(c, x, y, w, h, "#7b5340");
  rectangle(c, x, y, w, h - 8, "#a77757");
  rectangle(c, x + 2, y + 2, w - 4, 2, "#cca480");
  rectangle(c, x + 12, y + h - 6, 14, 2, "#43342e");
  rectangle(c, x + w - 26, y + h - 6, 14, 2, "#43342e");
}

function crt(c, x, y, active) {
  rectangle(c, x + 11, y + 28, 31, 11, "#a39a79");
  rectangle(c, x, y, 52, 32, "#ded0ad");
  rectangle(c, x + 4, y + 4, 44, 23, "#9f9374");
  rectangle(c, x + 7, y + 6, 38, 19, "#283c31");
  rectangle(c, x + 11, y + 10, active ? 27 : 13, 2, active ? "#aadeaf" : "#637962");
  rectangle(c, x + 11, y + 16, 19, 2, "#6ea788");
}

function memo(c, x, y, tinted = false) {
  rectangle(c, x + 4, y + 4, 22, 27, "#625842");
  rectangle(c, x, y, 22, 27, tinted ? "#edcc8c" : "#eae0c0");
  for (const offset of [5, 10, 14, 20]) rectangle(c, x + 4, y + offset, 14, 1, "#8a8a76");
}

function person(c, x, y, jacket, skin, hair, facing, player = false) {
  oval(c, x, y + 14, 17, 7, "#152a2c85");
  rectangle(c, x - 9, y + 5, 7, 11, "#272b31");
  rectangle(c, x + 3, y + 5, 7, 11, "#272b31");
  rectangle(c, x - 12, y - 8, 24, 17, jacket);
  rectangle(c, x - 7, y - 20, 15, 14, skin);
  rectangle(c, x - 9, y - 22, 17, 5, hair);
  rectangle(c, x + facing * 5, y - 14, 2, 2, "#342725");
  rectangle(c, x + facing, y - 7, 3, 10, player ? "#eccb9b" : "#e2dfcf");
  if (player) rectangle(c, x + facing * 13 - 4, y + 1, 8, 10, "#c4ac75");
}

function plant(c, x, y) {
  oval(c, x, y + 16, 16, 7, "#26292490");
  rectangle(c, x - 8, y + 4, 16, 15, "#935a45");
  rectangle(c, x - 2, y - 20, 5, 25, "#45654a");
  oval(c, x - 6, y - 11, 10, 6, "#82965b");
  oval(c, x + 8, y - 21, 8, 10, "#638451");
}

function drawExtra(c, extra) {
  const { x, y, prop } = extra;
  const stand = prop !== "vending" && prop !== "plaque" && prop !== "comic";
  if (stand) desk(c, x - 27, y - 11, 54, 17);
  if (prop === "stapler") {
    rectangle(c, x - 22, y - 33, 44, 24, "#94aa9e");
    rectangle(c, x - 19, y - 30, 38, 19, "#b4cfc16b");
    rectangle(c, x - 16, y - 15, 32, 4, "#3e3730");
    rectangle(c, x - 14, y - 22, 28, 6, "#ae404e");
    rectangle(c, x - 13, y - 23, 22, 2, "#dc7373");
  } else if (prop === "labels") {
    rectangle(c, x - 17, y - 24, 33, 16, "#43545a");
    rectangle(c, x - 11, y - 22, 21, 5, "#adbe9e");
    rectangle(c, x - 2, y - 10, 21, 5, "#f1e3c5");
  } else if (prop === "pager") {
    rectangle(c, x - 11, y - 22, 22, 14, "#2e3841");
    rectangle(c, x - 8, y - 19, 13, 5, "#aabd78");
    rectangle(c, x + 6, y - 19, 2, 2, "#f29579");
  } else if (prop === "vending") {
    rectangle(c, x - 21, y - 38, 42, 46, "#69434c");
    rectangle(c, x - 17, y - 34, 34, 19, "#b87e75");
    for (let shift = -12; shift < 16; shift += 9) rectangle(c, x + shift, y - 30, 5, 11, "#e6b88d");
    rectangle(c, x - 11, y - 8, 22, 6, "#312c31");
  } else if (prop === "comic") {
    rectangle(c, x - 26, y - 24, 52, 27, "#7c8175");
    for (let shift = -21; shift <= 11; shift += 16) {
      rectangle(c, x + shift, y - 19, 13, 16, "#e9dfbb");
      rectangle(c, x + shift + 3, y - 14, 7, 1, "#72736b");
      rectangle(c, x + shift + 3, y - 9, 4, 2, "#5d625a");
    }
  } else if (prop === "tape") {
    rectangle(c, x - 22, y - 24, 44, 16, "#45404a");
    rectangle(c, x - 14, y - 20, 25, 3, "#262a33");
    rectangle(c, x + 14, y - 16, 4, 3, "#96bd80");
    rectangle(c, x - 9, y - 28, 25, 6, "#252830");
    rectangle(c, x - 3, y - 26, 13, 2, "#eadcb3");
  } else if (prop === "phone") {
    rectangle(c, x - 15, y - 25, 31, 15, "#ceb996");
    rectangle(c, x - 19, y - 28, 8, 21, "#e0ccb0");
    for (let shift = -7; shift < 12; shift += 5) rectangle(c, x + shift, y - 20, 3, 6, "#827e6d");
    rectangle(c, x + 9, y - 24, 3, 2, "#d9404c");
  } else if (prop === "plaque") {
    rectangle(c, x - 23, y - 28, 46, 33, "#885c42");
    rectangle(c, x - 19, y - 24, 38, 25, "#e3c690");
    rectangle(c, x - 12, y - 19, 24, 2, "#9f7f50");
    rectangle(c, x - 8, y - 13, 16, 2, "#a9885c");
    rectangle(c, x + 9, y - 8, 6, 6, "#aa5a5a");
  } else {
    memo(c, x - 9, y - 33);
  }
}

const palettes = [["#527870", "#55746a"], ["#686f60", "#707866"], ["#5e5868", "#655e70"]];
const jackets = ["#6b455c", "#416074", "#89634e", "#6c684a", "#63567b", "#416c63"];
const skinTones = ["#c79a77", "#e7bc9a", "#ad7759", "#bd846a", "#dfb69a", "#94694e"];

function buildBackdrop(room) {
  const c = backdrop;
  const { caseIndex, moduleIndex } = room.run;
  const [base, tile] = palettes[moduleIndex];
  rectangle(c, 0, 0, WIDTH, HEIGHT, base);
  for (let y = 117; y < 546; y += 24) {
    for (let x = 18; x < WIDTH; x += 24) {
      rectangle(c, x, y, 23, 23, (x + y) % 48 ? tile : base);
      rectangle(c, x + 4, y + (x * 19 + y * 11) % 19, 10, 1, "#c3c6ab20");
    }
  }
  rectangle(c, 0, 70, WIDTH, 45, "#bdb69c");
  rectangle(c, 0, 107, WIDTH, 8, "#584f45");
  rectangle(c, 0, 115, WIDTH, 5, "#17272455");
  rectangle(c, 0, 546, WIDTH, 30, "#393c36");
  rectangle(c, 0, 542, WIDTH, 4, "#b09c79");
  for (const x of [12, 938]) rectangle(c, x, 116, 10, 426, "#293d38");
  for (const x of [105, 764]) {
    rectangle(c, x, 79, 86, 24, "#6d726d");
    rectangle(c, x + 4, 81, 78, 19, "#aab3a7");
    for (const y of [84, 89, 94]) rectangle(c, x + 4, y, 78, 1, "#6d726d");
  }
  rectangle(c, 332, 81, 296, 25, "#796851");
  rectangle(c, 335, 82, 290, 22, "#dfcea1");
  c.textAlign = "center";
  caption(c, room.file.department.toUpperCase(), 480, 98, "#3b382f");
  c.textAlign = "left";
  for (const x of [70, 879]) plant(c, x, 340);
  rectangle(c, 385, 248, 173, 78, "#a788651f");
  rectangle(c, 390, 254, 163, 65, "#c3946838");
  if (moduleIndex === 2) {
    rectangle(c, 352, 248, 242, 80, "#612b4e90");
    rectangle(c, 358, 254, 230, 68, "#91476670");
    caption(c, "APEX BUSINESS SYSTEMS", 383, 296, "#dab59d86", "bold 15px monospace");
  }

  const employee = moduleIndex * 3 + caseIndex;
  for (const { id, x, y } of room.stations) {
    if (id === room.extra?.id) {
      drawExtra(c, room.extra);
    } else if (id === "staff") {
      if (!room.termination) person(c, x + 20, y - 36, jackets[employee % jackets.length], skinTones[employee % skinTones.length], employee % 2 ? "#674c3c" : "#3e342f", -1);
      desk(c, x - 54, y - 24, 109, 34);
      crt(c, x - 54, y - 59, false);
      if (room.termination) {
        rectangle(c, x + 9, y - 37, 29, 24, "#b78e67");
        rectangle(c, x + 8, y - 39, 31, 4, "#d6ae81");
        rectangle(c, x + 22, y - 37, 5, 24, "#967755");
      }
    } else if (id === "elevator") {
      rectangle(c, x - 36, y - 67, 72, 71, "#555b53");
      rectangle(c, x - 30, y - 62, 61, 61, "#969c8d");
      rectangle(c, x, y - 60, 2, 59, "#5a6356");
      rectangle(c, x + 12, y - 78, 17, 6, "#edc17d");
    } else {
      desk(c, x - 50, y - 22, 100, 28);
      if (id !== "terminal") memo(c, x - 10, y - 35, id !== "file-a");
    }
  }
}

const stationLabels = { staff: "STAFF", "file-a": "FILE 01", "file-b": "FILE 02", terminal: "TERMINAL", brief: "ASSIGNMENT", elevator: "ELEVATOR" };
const sourceIndex = { staff: 0, "file-a": 1, "file-b": 2 };

export function draw(room) {
  if (!room) return;
  if (room !== currentRoom || room.termination !== currentTermination) {
    currentRoom = room;
    currentTermination = room.termination;
    buildBackdrop(room);
  }
  const c = context;
  c.drawImage(background, 0, 0);
  const nearby = nearestStation(room);
  for (const { id, x, y } of room.stations) {
    if (id === room.extra?.id) {
      if (nearby?.id === id) {
        rectangle(c, x - 23, y + 13, 46, 21, "#f1d28e");
        c.textAlign = "center";
        caption(c, "E", x, y + 28, "#312820");
      }
      continue;
    }
    if (id === "terminal") crt(c, x - 25, y - 57, !room.outcome);
    const active = nearby?.id === id;
    const marked = id === "terminal" ? room.outcome : room.reviewed.has(sourceIndex[id]);
    let label = stationLabels[id];
    if (id === "elevator" && room.final) label = "BELL";
    if (id === "staff" && room.termination) label = "VACANT";
    const width = label.length * 9 + 22;
    rectangle(c, x - width / 2, y + 20, width, 21, active ? "#f1d28e" : "#293b39");
    if (marked) rectangle(c, x - width / 2 + 4, y + 27, 4, 6, active ? "#526342" : "#a3c892");
    c.textAlign = "center";
    caption(c, label, x, y + 35, active ? "#312820" : "#f1e2bd");
  }
  c.textAlign = "left";
  person(c, room.player.x, room.player.y, "#6c3652", "#cfa078", "#392829", room.player.facing, true);
}
