# Connect your agent to Agent Office

[Back to Agent Office](README.md)

## Watch an agent on this computer

1. Start [Agent Office](README.md#run-locally) and open the **Live office** view.
2. Give your agent a task in your usual editor or terminal. For a quick try, ask it to read your project’s README and explain what the project does.
3. Return to Agent Office. A robot appears when the viewer sees a new activity event. Select an entry in the timeline to see what the agent reported. If several agents appear, select **View company** to find their offices.

There is no pairing step for supported local sessions. If your agent is already running, the viewer will pick up new activity once it starts watching. Earlier activity stays out of the timeline.

| Agent | Where Agent Office looks by default |
| --- | --- |
| Codex | Session files in `~/.codex/sessions` |
| Claude Code | Session files in `~/.claude/projects` |
| Gemini CLI | Chat files under `~/.gemini/tmp` |
| OpenCode | Tool updates in `~/.local/share/opencode/opencode.db` |

An agent can run in VS Code, another editor, or a terminal. Automatic detection depends on where it writes its session and whether its version emits a supported format.

## If the office stays empty

| What you see | What to try |
| --- | --- |
| **Reconnecting…** | Check that the launcher is still open. Start it again if it closed, then refresh the viewer. |
| **Waiting for first activity** | Keep the viewer open and ask your agent to read a file. Check that the agent ran on the same computer and under the same user account as the viewer. |
| **Last update** gets older | The clock shows how long it has been since the last reported action. Check the agent’s own app for its current state. |
| **Model · Not reported** | Model names appear when the watched session supplies one. You can still watch other activity. |

If you store sessions in a custom location, start the launcher with the corresponding environment variable already set. Agent Office uses `CODEX_HOME` for Codex, `CLAUDE_CONFIG_DIR` for Claude Code, `GEMINI_CLI_HOME` for Gemini CLI, and `XDG_DATA_HOME` for OpenCode.

## SSH, WSL, and containers

If your agent runs in a remote or separate environment, start Agent Office **in the same environment** so it can see the agent’s local session files. Use your editor’s port forwarding or an SSH tunnel to forward port **4317** to your computer. Then open [the local viewer](http://127.0.0.1:4317).

## Connect a different tool with the bridge

Use the bridge if your tool can send structured events.

1. Open **Sources → Another tool or a remote workspace** in Agent Office.
2. Select **Copy bridge URL**. Set `OFFICE_URL` to that URL in the process that sends the events. The link is private and expires when Agent Office stops.
3. Have the tool send a JSON POST for each action it reports. For example, this JavaScript sends a passing test event.

```js
await fetch(process.env.OFFICE_URL, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    agent: "Tester",
    project: "Shopping cart",
    kind: "test",
    status: "passed",
    label: "Cart tests passed",
    detail: "npm test",
  }),
});
```

| Field | What to send |
| --- | --- |
| `agent` | Required. A short, stable name for the agent. |
| `kind` | Required. One of `start`, `read`, `edit`, `test`, `delegate`, `command`, `end`, or `unknown`. |
| `label` | Required. A short description suitable for display. |
| `parent`, `task` | Optional. For delegation, put the child’s name in `agent`, the lead’s name in `parent`, and the assignment in `task`. |
| `status` | Optional. Use `passed` or `failed` for a reported test result. |
| `detail`, `project`, `model` | Optional. Add display-safe context such as a file name, project name, or reported model. |

Send only information you’re comfortable displaying. Leave credentials out of event payloads. Agent Office timestamps events as they arrive.

If your tool emits one JSON event per line, you can pipe that stream into `node pipe.mjs` with `OFFICE_URL` set. Pass a source name such as `node pipe.mjs "Claude Code"` to translate a supported native event stream. Plain terminal text needs an adapter.
