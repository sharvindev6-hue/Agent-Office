import test from "node:test";
import assert from "node:assert/strict";
import { adapter, bridgeEvent } from "./events.mjs";
test("model information comes only from supported reported fields", () => {
  const parse = adapter("Claude Code");
  assert.equal(parse({type:"system",subtype:"init",model:"claude-sonnet-4-5"})[0].model,"claude-sonnet-4-5");
  assert.deepEqual(adapter("Codex")({type:"thread.started",thread_id:"abc"}),[]);
  assert.equal(bridgeEvent({agent:"A",kind:"start",label:"Started",model:"gpt-5.4"}).model,"gpt-5.4");
  assert.equal(bridgeEvent({agent:"A",kind:"start",label:"Started",model:"sk-secret-value"}).model,undefined);
});
test("Codex only reports a pass with evidence, and masks arguments", () => {
  const parse = adapter("Codex");
  const run = (exit_code, aggregated_output) =>
    parse({
      type: "item.completed",
      item: {
        type: "command_execution",
        command: "node --test --token mysecret",
        exit_code,
        aggregated_output,
      },
    })[0];
  assert.equal(run(0, "0 passed").label, "Test command finished");
  assert.equal(run(0, "# pass 0\n# fail 0").label, "Test command finished");
  assert.equal(run(0, "# pass 3\n# fail 0").label, "Tests passed");
  assert.equal(run(0, "6 passed").label, "Tests passed");
  assert.equal(run(1, "1 failed").label, "Tests failed");
  assert.ok(!run(0, "").detail.includes("mysecret"));
  assert.equal(
    parse({
      type: "item.completed",
      item: {
        type: "file_change",
        status: "completed",
        changes: [{ path: "src/cart.ts" }],
      },
    })[0].label,
    "Edited cart.ts",
  );
});
test("Claude links only reported child actions and waits for tool success", () => {
  const parse = adapter("Claude Code");
  const msg = (part, parent_tool_use_id) =>
    parse({ message: { content: [part] }, parent_tool_use_id })[0];
  const child = msg({
    type: "tool_use",
    id: "a",
    name: "Agent",
    input: { description: "Fix cart" },
  });
  assert.equal(child.parent, "Claude Code");
  assert.equal(
    msg(
      {
        type: "tool_use",
        id: "b",
        name: "Edit",
        input: { file_path: "cart.ts" },
      },
      "a",
    ).kind,
    "command",
  );
  const result = msg({ type: "tool_result", tool_use_id: "b" }, "a");
  assert.equal(result.agent, child.agent);
  assert.equal(result.kind, "edit");
});
test("Gemini failed read does not animate success", () => {
  const parse = adapter("Gemini CLI");
  parse({
    type: "tool_use",
    tool_name: "read_file",
    tool_id: "a",
    parameters: { file_path: "secret" },
  });
  assert.equal(
    parse({ type: "tool_result", tool_id: "a", status: "error" })[0].kind,
    "unknown",
  );
});
test("OpenCode tool state and custom bridge", () => {
  assert.equal(
    adapter("OpenCode")({
      part: {
        type: "tool",
        tool: "read",
        state: { input: { filePath: "abc.js" }, status: "completed" },
      },
    })[0].label,
    "Read abc.js",
  );
  assert.equal(
    bridgeEvent({ agent: "A", kind: "read", label: "token=abcdef" }).label,
    "[hidden]",
  );
  assert.equal(bridgeEvent({ kind: "think" }), null);
});
