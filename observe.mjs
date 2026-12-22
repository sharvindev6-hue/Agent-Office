import { open, readdir, stat } from "node:fs/promises";
import { join, basename, dirname } from "node:path";
import { homedir } from "node:os";
import { adapter, modelName, projectName } from "./events.mjs";

export function decoder(source, emit) {
  const parse = adapter(source);
  const calls = new Map();
  let model;
  let structuredTools = false;
  function report(action) {
    emit({ ...action, model: action.model || model });
  }
  return (record) => {
    const p = record.payload;
    if (source === "Codex") {
      if (
        record.type === "turn_context" ||
        record.type === "token_usage_record"
      ) {
        model = modelName(p.model) || model;
        return;
      }
      if (record.type === "event_msg") {
        const item = p.item;
        if (p.type === "item_completed" && item) {
          if (item.type === "CommandExecution") {
            structuredTools = true;
            const read = item.parsed_cmd?.find(
              (cmd) => cmd.type === "read" && cmd.path,
            );
            if (read && item.exit_code === 0) {
              parse({
                type: "tool_use",
                id: item.id,
                name: "Read",
                input: { file_path: read.path },
              });
              return parse({
                type: "tool_result",
                tool_use_id: item.id,
              }).forEach(report);
            }
            const command = Array.isArray(item.command)
              ? item.command.join(" ")
              : item.command;
            return parse({
              type: "item.completed",
              item: { ...item, type: "command_execution", command },
            }).forEach(report);
          }
          if (item.type === "FileChange") {
            structuredTools = true;
            if (item.status !== "completed")
              return report({
                kind: "unknown",
                label: "File change did not complete",
              });
            const changes = Array.isArray(item.changes)
              ? item.changes
              : Object.keys(item.changes || {}).map((path) => ({ path }));
            return parse({
              type: "item.completed",
              item: { ...item, type: "file_change", changes },
            }).forEach(report);
          }
          if (item.type === "McpToolCall")
            return report({
              kind: "command",
              label:
                item.status === "completed"
                  ? "Tool finished"
                  : "Tool returned a result",
            });
          if (item.type === "AgentMessage")
            return report({ kind: "command", label: "Sent a message" });
        }
        if (p.type === "task_started")
          report({ kind: "start", label: "Started a task" });
        if (p.type === "task_complete")
          report({ kind: "end", label: "Finished the turn" });
        if (p.type === "turn_aborted")
          report({ kind: "end", label: "Turn stopped" });
        return;
      }
      if (record.type !== "response_item") return;
      if (["function_call", "custom_tool_call"].includes(p.type)) {
        if (structuredTools) return;
        calls.set(p.call_id, p);
        if (calls.size > 128) calls.delete(calls.keys().next().value);
        report({ kind: "command", label: "Requested a tool" });
        return;
      }
      if (!["function_call_output", "custom_tool_call_output"].includes(p.type))
        return;
      const call = calls.get(p.call_id);
      calls.delete(p.call_id);
      if (structuredTools) return;
      if (!call)
        return report({ kind: "command", label: "Tool returned a result" });
      const output = String(p.output || "");
      if (
        call.name === "apply_patch" &&
        /Success\. Updated the following files:/.test(output)
      ) {
        const changes = Array.from(output.matchAll(/^[AMD] (.+)$/gm), (m) => ({
          path: m[1],
        }));
        if (changes.length)
          return parse({
            type: "item.completed",
            item: { type: "file_change", status: "completed", changes },
          }).forEach(report);
      }
      if (["exec_command", "shell_command", "shell"].includes(call.name)) {
        const args = JSON.parse(call.arguments);
        const command = args.cmd || args.command;
        const exit = output.match(
          /^(?:Exit code: |Process exited with code )(-?\d+)/im,
        );
        if (exit && typeof command === "string")
          return parse({
            type: "item.completed",
            item: {
              type: "command_execution",
              command,
              exit_code: Number(exit[1]),
              aggregated_output: output,
            },
          }).forEach(report);
      }
      return report({ kind: "command", label: "Tool returned a result" });
    }
    if (source === "Gemini CLI") {
      model = modelName(record.model) || model;
      if (record.type === "user")
        report({ kind: "start", label: "Received a task" });
      if (record.type === "gemini")
        report({ kind: "command", label: "Sent a response" });
      for (const tool of record.toolCalls || []) {
        parse({
          type: "tool_use",
          tool_id: tool.id,
          tool_name: tool.name,
          parameters: tool.args,
        }).forEach(report);
        if (["success", "error"].includes(tool.status))
          parse({
            type: "tool_result",
            tool_id: tool.id,
            status: tool.status,
            output: tool.resultDisplay,
          }).forEach(report);
      }
      return;
    }
    if (source === "Claude Code") {
      model = modelName(record.message?.model) || model;
      if (record.type === "user" && typeof record.message?.content === "string")
        report({ kind: "start", label: "Received a task" });
      if (
        record.type === "assistant" &&
        record.message?.stop_reason === "end_turn"
      )
        report({ kind: "end", label: "Finished the turn" });
    }
    parse(record).forEach(report);
  };
}

export function observe(send, env = process.env) {
  const home = homedir();
  const roots = [
    ["Codex", join(env.CODEX_HOME || join(home, ".codex"), "sessions")],
    [
      "Claude Code",
      join(env.CLAUDE_CONFIG_DIR || join(home, ".claude"), "projects"),
    ],
    ["Gemini CLI", join(env.GEMINI_CLI_HOME || home, ".gemini", "tmp")],
  ];
  const files = new Map(),
    names = new Map(),
    counts = new Map();
  function identity(source, id) {
    const key = source + ":" + id;
    if (!names.has(key)) {
      const n = (counts.get(source) || 0) + 1;
      counts.set(source, n);
      names.set(key, source + (n === 1 ? "" : " " + n));
    }
    return names.get(key);
  }
  function session(source, id, parentId) {
    let project;
    const parse = decoder(source, (event) => {
      const parent = parentId ? identity(source, parentId) : undefined;
      const name = identity(source, id);
      const child = event.agent && event.agent !== source;
      send({
        ...event,
        agent: child ? name + " · " + event.agent : name,
        parent: child ? name : parent,
        model: child ? undefined : event.model,
        project,
      });
    });
    return (record) => {
      project =
        projectName(
          record.cwd ?? record.payload?.cwd ?? record.directories?.[0],
        ) || project;
      if (source === "Codex" && record.type === "session_meta") {
        const spawn = record.payload?.source?.subagent?.thread_spawn;
        if (typeof spawn?.parent_thread_id === "string")
          parentId = spawn.parent_thread_id;
      }
      parse(record);
    };
  }
  async function scan(source, dir, initial, depth = 0) {
    if (depth > 6) return;
    const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
    for (const entry of entries) {
      const file = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (source === "Gemini CLI" && depth === 1 && entry.name !== "chats")
          continue;
        await scan(source, file, initial, depth + 1);
        continue;
      }
      if (!entry.isFile() || !file.endsWith(".jsonl")) continue;
      if (source === "Gemini CLI" && basename(dir) !== "chats") continue;
      if (source === "Codex" && !entry.name.startsWith("rollout-")) continue;
      try {
        const info = await stat(file);
        let state = files.get(file);
        if (!state || state.ino !== info.ino || state.offset > info.size) {
          const parent =
            basename(dir) === "subagents" ? basename(dirname(dir)) : undefined;
          const name = basename(file, ".jsonl");
          const id =
            source === "Codex"
              ? name.match(/[a-f0-9-]{36}$/i)?.[0] || name
              : name;
          state = {
            ino: info.ino,
            offset: initial ? info.size : 0,
            carry: Buffer.alloc(0),
            parse: session(source, id, parent),
          };
          files.set(file, state);
        }
        if (info.size === state.offset) continue;
        const handle = await open(file, "r");
        try {
          const chunk = Buffer.alloc(
            Math.min(info.size - state.offset, 2 ** 20),
          );
          const { bytesRead } = await handle.read(
            chunk,
            0,
            chunk.length,
            state.offset,
          );
          state.offset += bytesRead;
          const data = Buffer.concat([
            state.carry,
            chunk.subarray(0, bytesRead),
          ]);
          let start = 0;
          for (
            let end = data.indexOf(10);
            end !== -1;
            end = data.indexOf(10, start)
          ) {
            try {
              state.parse(JSON.parse(data.toString("utf8", start, end)));
            } catch {}
            start = end + 1;
          }
          state.carry =
            data.length - start > 2 ** 22
              ? Buffer.alloc(0)
              : Buffer.from(data.subarray(start));
        } finally {
          await handle.close();
        }
      } catch {
        /* A session may rotate while being read. */
      }
    }
  }
  const dbPath = join(
    env.XDG_DATA_HOME || join(home, ".local", "share"),
    "opencode",
    "opencode.db",
  );
  let db,
    query,
    watermark = Date.now();
  const parsers = new Map();
  let seen = new Set();
  async function openCode() {
    if (!db) {
      if (!(await stat(dbPath).catch(() => null))) return;
      const { DatabaseSync } = await import("node:sqlite");
      db = new DatabaseSync(dbPath, { readOnly: true });
      const modern = db
        .prepare("SELECT 1 FROM sqlite_master WHERE name='session_part'")
        .get();
      const table = modern ? "session_part" : "part";
      const sessions = modern ? "session_v2" : "session";
      query = db.prepare(
        "SELECT p.session_id,p.time_updated,p.data,s.parent_id,s.directory FROM " +
          table +
          " p LEFT JOIN " +
          sessions +
          " s ON s.id=p.session_id WHERE p.time_updated>=? ORDER BY p.time_updated",
      );
    }
    for (const row of query.all(watermark)) {
      if (row.time_updated > watermark) {
        watermark = row.time_updated;
        seen = new Set();
      }
      const part = JSON.parse(row.data);
      if (part.type !== "tool") continue;
      const key = [row.session_id, part.callID, part.state?.status].join("/");
      if (seen.has(key)) continue;
      seen.add(key);
      if (!parsers.has(row.session_id))
        parsers.set(
          row.session_id,
          session("OpenCode", row.session_id, row.parent_id),
        );
      parsers.get(row.session_id)({ part, cwd: row.directory });
    }
  }
  async function poll(initial) {
    await Promise.all(roots.map(([source, dir]) => scan(source, dir, initial)));
    try {
      await openCode();
    } catch {
      db?.close();
      db = undefined;
    }
    setTimeout(() => poll(false), 1000).unref();
  }
  return poll(true);
}
