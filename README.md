<h1 align="center">Agent Office</h1>

<p align="center">Watch your coding agents work in a miniature pixel-art office.</p>

<p align="center">
  <a href="#run-locally">Run locally</a> ·
  <a href="#explore-the-office">Explore the office</a> ·
  <a href="CONNECTING.md">Connect your agent</a>
</p>

<p align="center">
  <a href="https://github.com/sharvindev6-hue/Agent-Office/actions/workflows/check.yml"><img src="https://github.com/sharvindev6-hue/Agent-Office/actions/workflows/check.yml/badge.svg?branch=main" alt="Check Agent Office workflow status"></a>
</p>

![Pixel works at a laptop in a miniature office next to an activity timeline](docs/screenshots/solo-demo.png)

Agent Office shows what your coding agents are doing in a local browser tab. Give your agent a task in your usual editor or terminal. As it reports activity, its robot goes to the bookshelf to read, the laptop to edit, or the workbench to run tests.

## Run locally

1. Install Node.js 24. Clone this repository or use **Code → Download ZIP** on GitHub and extract it.
2. Open the project folder and start Agent Office.

   | Platform | How to start |
   | --- | --- |
   | Windows | Double-click **Start Agent Office.cmd** |
   | macOS | Open **Start Agent Office.command** |
   | Linux | Run `sh start-agent-office.sh` |
   | Any platform | Run `npm run open` from the project folder |

3. The launcher installs dependencies on first run and opens [Agent Office](http://127.0.0.1:4317). Leave the launcher window open while you watch.
4. In the browser, select **Try demo** to see a sample with no account or agent required. To watch real work, leave the viewer on **Live office** and give your agent a task in its own app.

**Using Codex, Claude Code, Gemini CLI, or OpenCode locally?** Agent Office picks up new activity automatically when the tool writes a supported local session file or database. See [Connect your agent](CONNECTING.md) for setup by tool, help with an empty office, and remote or custom integrations.

## Explore the office

- **Office** shows one agent. Select a timeline entry to see the reported action and available details.
- **Company** shows multiple agents. Select an office to see that agent’s timeline.
- **Solo demo** plays through a shopping cart bug fix. **Team demo** shows how two agents split the fix and test work.

| Company view | Echo’s office |
| --- | --- |
| ![Company view with Nova’s garden workshop and Echo’s night lab](docs/screenshots/company-view.png) | ![Echo in the night lab with a timeline entry assigning the cart tests](docs/screenshots/echo-office.png) |

## Privacy

Agent Office runs on your computer and keeps recent activity in memory. The tool you use controls its own session files and sends its normal requests to its provider.

## Contribute

See [Contributing](CONTRIBUTING.md) for development and test commands.
