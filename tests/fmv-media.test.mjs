import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import test from "node:test";
import { departmentClips, images, vacantRecords } from "../dist/fmv/campaign-content.mjs";
import { facilities, operations, personnel, purchasing, serviceDesk } from "../dist/fmv/departments.mjs";

const fmv = new URL("../dist/fmv/", import.meta.url);
const openingRooms = [facilities, purchasing, serviceDesk, personnel, operations];

function mediaFile(path) {
  const url = new URL(path, fmv);
  assert.ok(statSync(url).size > 0, path + " should be a non-empty file");
  return url;
}

test("FMV conversations and ending clips ship with their media and captions", () => {
  const openings = openingRooms.flatMap(({ conversation }) => [
    conversation.introductionMedia.base,
    conversation.replyMedia.base,
  ]);
  const later = Object.values(departmentClips).flatMap(room =>
    Object.values(room).filter(value => typeof value?.base === "string").map(({ base }) => base)
  );
  const clips = [
    ...openings, ...later,
    "media/orientation", "media/paul-briefing", "media/campaign/ceo-suite-orientation",
    "media/sandra-outage", "media/sandra-restoration",
  ];
  for (const base of clips) {
    mediaFile(base + ".mp4");
    const captions = readFileSync(mediaFile(base + ".vtt"), "utf8");
    assert.match(captions, /^WEBVTT\b/, base);
    assert.match(captions, /(?:\d{2,}:)?\d{2}:\d{2}\.\d{3} --> (?:\d{2,}:)?\d{2}:\d{2}\.\d{3}/, base);
  }
  // The two detour clips share the existing Service Desk poster.
  for (const base of clips.filter(base => !["media/sandra-outage", "media/sandra-restoration"].includes(base))) {
    mediaFile(base + ".jpg");
  }
});

test("FMV entrances, vacant offices, and conversation idles are included in the static site", () => {
  for (const { media, conversation } of openingRooms) {
    mediaFile("media/" + media.entrance + ".jpg");
    mediaFile("media/" + media.entrance + ".mp4");
    mediaFile(media.office);
    mediaFile(media.records);
    mediaFile(conversation.idle);
  }
  for (const room of Object.values(departmentClips)) {
    mediaFile("media/campaign/" + room.key + "-entry.jpg");
    mediaFile("media/campaign/" + room.conversationIdle);
  }
  for (const [id, key] of Object.entries(images)) {
    if (!vacantRecords[id]) continue;
    mediaFile("media/campaign/" + key + "-vacant.jpg");
    mediaFile(id === "maintenance" ? "media/facilities-entry.jpg" : "media/campaign/" + key + "-vacant-entry.jpg");
  }
  for (const path of [
    "media/it-entry.jpg", "media/it-entry.mp4", "media/paul-conversation-idle.mp4",
    "media/sandra-outage-idle.mp4", "media/campaign/private-office-entry.jpg", "media/campaign/hr-records-entry.jpg",
    "fonts/VT323-Regular.ttf", "fonts/VT323-OFL.txt",
  ]) {
    mediaFile(path);
  }
});
