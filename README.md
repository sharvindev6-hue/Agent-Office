<h1 align="center">Agent Office</h1>

<p align="center">Watch your coding agents work in a miniature pixel-art office.</p>

<p align="center">
  <a href="#run-locally">Run locally</a> ·
  <a href="#explore-the-office">Explore the office</a> ·
  <a href="#watch-local-agents">Supported agents</a> ·
  <a href="#connect-another-agent">Agent bridge</a>
</p>

<p align="center">
  <a href="https://github.com/sharvindev6-hue/Agent-Office/actions/workflows/check.yml"><img src="https://github.com/sharvindev6-hue/Agent-Office/actions/workflows/check.yml/badge.svg?branch=main" alt="Check Agent Office workflow status"></a>
</p>

![Pixel fixes a cart total in the sunset studio with a replay timeline alongside the room](docs/screenshots/solo-demo.png)

A file read takes Pixel to the bookshelf. An edit takes it to the laptop. A test run lights up the workbench. Select a timeline entry to see the reported action and any available details.

The neighborhood has a slowly turning windmill, a rippling flag, birds in flight, and swaying hedges. Inside the office, string lights twinkle and dust catches the sunlight.

## Run locally

Clone or download this repository and install Node.js 24. Run the launcher from the project folder. It installs dependencies on the first run and opens the browser. Keep the launcher terminal open while you use the viewer.

| Platform | Launcher |
| --- | --- |
| Windows | Open [Start Agent Office.cmd](Start%20Agent%20Office.cmd) |
| macOS | Open [Start Agent Office.command](Start%20Agent%20Office.command) |
| Linux | Run `sh start-agent-office.sh` |
| Any platform | Run `npm run open` |

For a manual start, run

```sh
npm ci
npm run dev
```

Open [Agent Office](http://127.0.0.1:4317). After the first build, `npm start` serves it again.

## Explore the office

Select **Solo demo** to replay a cart bug fix, or **Team demo** to follow a handoff between agents. Both demos use scripted events and work without a coding agent.

Pixel works in a sunset studio. Nova has a garden workshop with a window desk. Echo floats through a night lab with twin monitors and server racks. Speech bubbles show an assigned task or the last reported action. The timeline keeps the details.

| Company view | Echo’s office |
| --- | --- |
| ![Company view with Nova’s garden workshop and Echo’s night lab](docs/screenshots/company-view.png) | ![Echo in the night lab with a timeline entry assigning the cart tests](docs/screenshots/echo-office.png) |
| See agents grouped by parent, with up to six rooms per floor. | Select a room to inspect that agent’s timeline. |

## Watch local agents

The live office starts empty. Start the viewer before working, then keep prompting your agents in your usual editor or terminal. New session events appear automatically. Select **View company** to see all reported agents. The server watches for new activity across local projects in the locations below, starting at the end of existing files. Closing the viewer leaves agents running.

| Source | Local activity |
| --- | --- |
| Codex | `~/.codex/sessions/**/rollout-*.jsonl` |
| Claude Code | `~/.claude/projects/**/*.jsonl` |
| Gemini CLI | `~/.gemini/tmp/*/chats/*.jsonl` |
| OpenCode | Tool updates in `~/.local/share/opencode/opencode.db` |

The server honors CODEX_HOME, CLAUDE_CONFIG_DIR, GEMINI_CLI_HOME and XDG_DATA_HOME. Coverage varies by agent version and session settings. If an editor stores its activity remotely, use the bridge or run Agent Office in that environment. Separate sessions get separate offices. Each room holds the last reported action.

## Connect another agent

Open **Sources**, expand **Another tool or a remote workspace** and select **Copy bridge URL**. Hook your agent's tool callbacks to send one JSON POST per reported action. Send display-safe labels, short stable agent names and no credentials. The URL expires when the server stops.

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
