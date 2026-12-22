import test from "node:test";
import assert from "node:assert/strict";
import { Timeline, upperBound, clock } from "./timeline.ts";

test("live memory stays bounded and preserves quiet agents and task assignments", () => {
  const live = new Timeline();
  live.append({ agent: "Lead", kind: "start", at: 0, label: "Started" });
  live.append({
    agent: "Child",
    kind: "delegate",
    at: 1,
    parent: "Lead",
    task: "Fix",
    label: "Assigned",
  });
  for (let at = 2; at < 2000; at++)
    live.append({ agent: "Child", kind: "edit", at, label: "Edited" });
  assert.equal(live.past.length, 500);
  assert.ok(live.snapshot().length <= 105);
  assert.equal(live.snapshot()[0].agent, "Lead");
  assert.equal(live.snapshot()[1].task, "Fix");
  assert.equal(live.snapshot().at(-1).at, 1999);
});

test("incremental agent grouping matches playback through a late delegation", () => {
  const live = new Timeline();
  const events = [
    { at: 0, agent: "A", kind: "start", label: "Started" },
    { at: 0.234, agent: "B", kind: "read", label: "Read" },
    { at: 0.234, agent: "B", kind: "delegate", parent: "A", label: "Assigned" },
    { at: 35, agent: "A", kind: "end", label: "Ended" },
  ];
  for (const event of events) live.append(event);
  assert.equal(upperBound(events, 0.233), 1);
  const replay = Timeline.replay(events, upperBound(events, 0.234));
  assert.deepEqual(replay.floors, live.floors);
  assert.deepEqual(replay.floors.get("A"), ["B"]);
  assert.equal(replay.byAgent.get("A").length, 1);
  assert.equal(live.byAgent.get("A").length, 2);
  assert.equal(clock(6001), "100:01");
});
