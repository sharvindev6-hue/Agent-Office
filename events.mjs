const clean = (value) =>
  String(value ?? "")
    .replace(
      /(?:[^\s=]*(?:key|password|token|secret|authorization)\S*[=: ]+\S+|[\w-]{25,}|https?:\/\/\S+)/gi,
      "[hidden]",
    )
    .slice(0, 150);
export const modelName = (value) =>
  typeof value === "string" && /^[a-zA-Z0-9][a-zA-Z0-9._:/-]{0,79}$/.test(value) && !/(?:token|secret|password|api[_-]?key|^sk[-_])/i.test(value) && !/[A-Za-z0-9_-]{40,}/.test(value)
    ? value
    : undefined;
export function projectName(value) {
  if(typeof value!=="string")return undefined;
  const name=value.trim().replace(/[/\\]+$/,"").split(/[/\\]/).at(-1);
  return name ? clean(name) : undefined;
}
export function bridgeEvent(e) {
  if (
    !e ||
    typeof e.agent !== "string" ||
    !e.agent.trim() ||
    ![
      "start",
      "read",
      "edit",
      "test",
      "delegate",
      "command",
      "end",
      "unknown",
    ].includes(e.kind) ||
    typeof e.label !== "string"
  )
    return null;
  return {
    status: ["passed", "failed"].includes(e.status) ? e.status : undefined,
    agent: clean(e.agent),
    kind: e.kind,
    label: clean(e.label),
    parent: clean(e.parent),
    task: clean(e.task),
    detail: clean(e.detail),
    model: modelName(e.model),
    project: projectName(e.project),
  };
}
export function adapter(source) {
  const pending = new Map(),
    children = new Map();
  function child(id) {
    if (!children.has(id)) children.set(id, "Agent " + (children.size + 1));
    return children.get(id);
  }
  function command(raw, code, output = "", explicitExit = true) {
    const cmd = String(raw || "")
      .replace(/^.*?(?:-Command | -lc )['"]?/i, "")
      .replace(/^rtk (proxy )?/, "")
      .replace(/['"]$/, "")
      .trim();
    const read = cmd.match(
      /^(?:cat|type|Get-Content)(?: -LiteralPath)? ['"]?([\w./\\ -]+)$/i,
    );
    if (read && code === 0) return file("read", read[1]);
    if (
      /^(?:npm (?:run )?test|pnpm test|yarn test|node --test|(?:npx )?(?:vitest|jest)|pytest|python -m pytest|cargo test|go test|dotnet test)(?: |$)/.test(
        cmd,
      ) &&
      !/[;&|<>]/.test(cmd)
    ) {
      const failed =
        /\b(?:[1-9]\d* failed|FAIL(?!\s+0\b)\b|not ok \d|fail [1-9])/i.test(
          output,
        );
      const passed = /\b(?:[1-9]\d* passed|PASS(?!\s+0\b)\b|pass [1-9])/i.test(
        output,
      );
      return {
        kind: "test",
        status:
          code === 0 && passed && !failed
            ? "passed"
            : code != null && code !== 0 && failed
              ? "failed"
              : undefined,
        label:
          code === 0 && passed && !failed
            ? "Tests passed"
            : code != null && code !== 0 && failed
              ? "Tests failed"
              : code == null
                ? "Running test command"
                : code === 0
                  ? "Test command finished"
                  : "Test command failed",
        detail:
          clean(cmd.split(" ").slice(0, 2).join(" ")) +
          (explicitExit && code != null ? " · exit " + code : ""),
      };
    }
    return {
      kind: "command",
      label:
        code == null
          ? "Started a command"
          : code === 0
            ? "Command finished"
            : "Command failed",
      detail: clean(cmd.split(" ")[0]),
    };
  }
  function file(kind, path) {
    return {
      kind,
      label:
        (kind === "read" ? "Read " : "Edited ") +
        clean(
          String(path || "a file")
            .split(/[/\\]/)
            .pop(),
        ),
    };
  }
  function tool(name, input = {}, id, done = false, fail = false, result = "") {
    if (!done) {
      pending.set(id, { name, input });
      return { kind: "command", label: "Requested " + clean(name) };
    }
    if (
      fail &&
      input.command &&
      /\b(FAIL|[1-9]\d* failed|not ok \d)/i.test(result)
    )
      return command(input.command, 1, result, false);
    if (fail) return { kind: "unknown", label: clean(name) + " failed" };
    if (/^(read|read_file|readfile)$/i.test(name))
      return file("read", input.file_path || input.filePath || input.path);
    if (/^(write|edit|write_file|replace|multiedit)$/i.test(name))
      return file("edit", input.file_path || input.filePath || input.path);
    if (input.command) return command(input.command, 0, result, false);
    return { kind: "unknown", label: clean(name) + " finished" };
  }
  return (e) => {
    let a = [];
    const i = e.item;
    const actor = e.parent_tool_use_id ? child(e.parent_tool_use_id) : source;
    if (source === "Claude Code" && e.type === "system" && e.subtype === "init" && modelName(e.model))
      return [{agent:source,kind:"start",label:"Agent connected",model:modelName(e.model)}];
    if (
      e.type === "error" ||
      e.type === "turn.failed" ||
      e.is_error ||
      (e.type === "result" && e.status === "error")
    )
      a.push({ kind: "unknown", label: "Agent reported an error" });
    else if (i?.type === "command_execution")
      a.push(command(i.command, i.exit_code, i.aggregated_output));
    else if (
      i?.type === "file_change" &&
      e.type === "item.completed" &&
      i.status === "completed"
    )
      a = i.changes.map((c) => file("edit", c.path));
    else if (
      i?.type === "collab_tool_call" &&
      i.tool === "spawn_agent" &&
      i.status === "completed"
    )
      a = i.receiver_thread_ids.map((id) => ({
        agent: "Agent " + id.slice(0, 8),
        parent: source,
        kind: "delegate",
        label: "Delegated by " + source,
      }));
    else if (e.part?.type === "tool" && e.part.state) {
      const s = e.part.state;
      a.push(
        tool(
          e.part.tool,
          s.input,
          e.part.callID,
          s.status === "completed" || s.status === "error",
          s.status === "error",
          s.output,
        ),
      );
    } else
      for (const part of Array.isArray(e.message?.content)
        ? e.message.content
        : [e]) {
        if (
          part.type === "tool_use" &&
          ["Agent", "Task"].includes(part.name) &&
          part.id
        ) {
          a.push({
            kind: "delegate",
            agent: child(part.id),
            parent: actor,
            label: "Delegated by " + actor,
            task: clean(part.input?.description),
          });
          continue;
        }
        if (part.type === "tool_use")
          a.push(
            tool(
              part.name || part.tool_name,
              part.input || part.parameters,
              part.id || part.tool_id,
            ),
          );
        if (part.type === "tool_result") {
          const id = part.tool_use_id || part.tool_id,
            p = pending.get(id);
          if (p)
            a.push(
              tool(
                p.name,
                p.input,
                id,
                true,
                part.is_error || part.status === "error",
                part.content || part.output,
              ),
            );
          pending.delete(id);
        }
      }
    if (!a.length && i && e.type === "item.completed" && i.type !== "tool_call")
      a.push({
        kind: "unknown",
        label:
          i.type === "agent_message"
            ? "Sent a message"
            : "Reported " + clean(i.type).replaceAll("_", " "),
      });
    return a.map((x) => ({ agent: actor, ...x }));
  };
}
