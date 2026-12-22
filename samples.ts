import type { Action } from "./timeline";
export const solo: Action[] = [
  [0, "start", "Started the task", "Fix the cart total"],
  [3, "read", "Read cart.test.ts", "tests/cart.test.ts"],
  [6, "test", "Ran cart tests", "npm test -- cart"],
  [
    9,
    "test",
    "1 test failed",
    "Removing an item left the total at $30 instead of $10.",
  ],
  [12, "read", "Read cart.ts", "src/cart.ts"],
  [
    16,
    "edit",
    "Edited cart.ts",
    "Recalculated the total after removing an item.",
  ],
  [22, "test", "Reran cart tests", "npm test -- cart"],
  [
    26,
    "test",
    "All 6 tests passed",
    "Removing an item now leaves the expected $10 total.",
  ],
].map(([at, kind, label, detail]) => ({
  at: +at,
  status: at === 9 ? "failed" : at === 26 ? "passed" : undefined,
  kind: kind as Action["kind"],
  label: String(label),
  detail: String(detail),
  agent: "Pixel",
}));
export const team: Action[] = [
  solo[0],
  {
    at: 1,
    kind: "delegate",
    agent: "Nova",
    parent: "Pixel",
    task: "Fix the total",
    label: "Assigned to fix the total",
  },
  {
    at: 2,
    kind: "delegate",
    agent: "Echo",
    parent: "Pixel",
    task: "Check cart tests",
    label: "Assigned to check cart tests",
  },
  ...solo
    .slice(1)
    .map((e) => ({ ...e, agent: e.at >= 12 && e.at < 22 ? "Nova" : "Echo" })),
];
