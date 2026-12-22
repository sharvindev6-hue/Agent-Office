import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, appendFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { observe } from "./observe.mjs";

test("local observer skips history, follows partial writes and keeps sessions separate", async () => {
  const root = await mkdtemp(join(tmpdir(), "office-watch-"));
  const actions = [];
  const line = (value) => JSON.stringify(value) + "\n";
  const item = (value) =>
    line({
      type: "event_msg",
      payload: { type: "item_completed", item: value },
    });
  try {
    for (const path of ["sessions", "projects", ".gemini/tmp/test/chats"])
      await mkdir(join(root, path), { recursive: true });
    const file = join(root, "sessions", "rollout-existing.jsonl");
    await writeFile(
      file,
      line({ type: "event_msg", payload: { type: "task_started" } }),
    );
    await observe((event) => actions.push(event), {
      CODEX_HOME: root,
      CLAUDE_CONFIG_DIR: root,
      GEMINI_CLI_HOME: root,
      XDG_DATA_HOME: root,
    });
    await appendFile(
      file,
      line({ type: "turn_context", payload: { model: "fixture-model" } }) +
        item({
          type: "CommandExecution",
          parsed_cmd: [{ type: "read", path: "/private/cart.ts" }],
          exit_code: 0,
        }) +
        '{"type":',
    );
    await writeFile(
      join(root, "projects", "claude.jsonl"),
      line({
        type: "assistant",
        message: {
          model: "fixture",
          content: [
            {
              type: "tool_use",
              name: "Edit",
              id: "x",
              input: { file_path: "/private/total.ts" },
            },
          ],
        },
      }) +
        line({
          type: "user",
          message: {
            content: [
              {
                type: "tool_result",
                tool_use_id: "x",
                content: "private output",
              },
            ],
          },
        }),
    );
    await writeFile(
      join(root, ".gemini/tmp/test/chats/session.jsonl"),
      line({ type: "user", content: "private prompt" }),
    );
    await wait(1400);
    await appendFile(
      file,
      '"event_msg","payload":{"type":"task_complete"}}\n' +
        item({
          type: "FileChange",
          status: "completed",
          changes: { "src/cart.ts": {} },
        }),
    );
    for (let i = 0; i < 40 && actions.length < 6; i++) await wait(100);
    assert.deepEqual(
      actions.filter((a) => a.agent === "Codex").map((a) => a.kind),
      ["read", "end", "edit"],
    );
    assert.equal(actions.find((a) => a.kind === "read").model, "fixture-model");
    assert.ok(
      actions.some(
        (a) => a.agent === "Claude Code" && a.label === "Edited total.ts",
      ),
    );
    assert.ok(
      actions.some((a) => a.agent === "Gemini CLI" && a.kind === "start"),
    );
    assert.ok(!JSON.stringify(actions).includes("private"));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
