# Agent Office

Watch a coding task unfold in a miniature 3D office. A file read takes the robot to the bookshelf. An edit takes it to the laptop. A test run lights up the workbench. Click a timeline entry for the evidence behind it.

## Run locally

Install Node.js 24, then open **Start Agent Office.cmd** on Windows or **Start Agent Office.command** on macOS. On Linux, run `sh start-agent-office.sh`. You can also run `npm run open` from the project folder. The launcher installs dependencies on the first run and opens the browser. Leave its terminal open while you use the viewer.

For a manual start, run

```sh
npm ci
npm run dev
```

Open [Agent Office](http://127.0.0.1:4317). After the first build, `npm start` serves it again. The isometric pixel renderer projects 3D furniture onto a 384 × 298 Canvas. All fonts, sprites and room details are local.

Pixel works in a sunset studio. Nova has a garden workshop with a window desk. Echo floats through a night lab with twin monitors and server racks. Speech bubbles show an assigned task or the last reported action. The timeline keeps the details.

The live office starts empty. Work in your usual editor or terminal. New session events appear automatically. Use **View company** to see all reported agents without interrupting the office you are watching. Company view groups offices by parent and renders up to six rooms per floor. Click a room to focus its timeline.

For a walkthrough without a CLI, select **Solo demo** or **Team demo**. These use scripted examples only.

## Watch local agents

Start the viewer before working. Keep prompting your agents in their own apps. The server watches new activity across all local projects in the following locations, starting at the end of existing files. Closing the viewer leaves agents running.

| Source | Local activity |
| --- | --- |
| Codex | `~/.codex/sessions/**/rollout-*.jsonl` |
| Claude Code | `~/.claude/projects/**/*.jsonl` |
| Gemini CLI | `~/.gemini/tmp/*/chats/*.jsonl` |
| OpenCode | Tool updates in `~/.local/share/opencode/opencode.db` |

The server honors CODEX_HOME, CLAUDE_CONFIG_DIR, GEMINI_CLI_HOME and XDG_DATA_HOME. Coverage varies by agent version and session settings. If an editor stores its activity remotely, use the bridge or run Agent Office in that environment. Separate sessions get separate offices. Each room holds the last reported action.

## Connect another agent

Open **Sources**, expand **Other tools** and copy the private URL. Hook your agent's tool callbacks to send one JSON POST per reported action. Send display-safe labels, short stable agent names and no credentials. The URL expires when the server stops.

```js
await fetch(process.env.OFFICE_URL, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    agent: "Tester",
    parent: "Lead",
    task: "Check cart",
    kind: "test",
    status: "passed",
    label: "6 tests passed",
    detail: "npm test",
  }),
});
```

Required fields are `agent`, `kind` and `label`. Kinds are start, read, edit, test, delegate, command, end and unknown. For delegation, set agent to the child and parent to its lead. Report each agent separately. Test status can be passed or failed. Timestamps come from the listener.

An optional `project` field supplies a display name for the project. An optional `model` field identifies the model reported for that agent. The viewer shows “Not reported” when model information is unavailable. The watcher can read model names from Codex turn context, Claude assistant messages and Gemini responses. Other native streams only show model information when their adapter can identify a reported model.

For JSON Lines, set OFFICE_URL in your shell and pipe normalized events into `node pipe.mjs`. To adapt an existing native stream, pipe into `node pipe.mjs "Claude Code"` or use another source name from the table. Plain terminal prose needs an adapter.

## Privacy and checks

The server listens on 127.0.0.1. Agent Office writes no recordings or raw logs. The server keeps a rolling window of recent activity in memory during the run, including the last reported task and station for each agent. The open page keeps the final state visible until you reload or connect again. The viewer sends selected fields with best-effort masking to the local page. The custom bridge does not save raw events. Agent providers still receive their normal requests.

See [CONTRIBUTING.md](CONTRIBUTING.md) for local development and test guidance.

Run `npm test` for adapter and live timeline tests. Run `npm run build`, `npx playwright install chromium`, then `node smoke.mjs` for browser checks. Browser checks use sample and bridge data without spending model quota.

For a comprehension check, show the whole team demo to a new viewer once. Ask what broke, who worked on it, and how they knew it was fixed. Look for the stale cart total, Nova's edit, and Echo's six passing tests.
