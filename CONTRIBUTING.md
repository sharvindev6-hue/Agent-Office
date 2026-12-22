# Contributing to Agent Office

Use Node.js 24 and npm. Run `npm ci` and `npm run dev`. Rebuild frontend changes with `npm run build` and restart the server for changes to server modules.

## Where to work

- `events.mjs` translates reported tool events. Add synthetic fixtures to `events.test.mjs` for new mappings. Keep unknown results neutral.
- `server.mjs` owns the local process and event stream. Keep live activity in memory.
- `timeline.ts` defines the event type and indexes agents. `sessions.ts` connects the viewer. `samples.ts` contains the two scripted demos.
- `app.tsx` and `Company.tsx` control the views. `room.tsx` and `pixels.ts` draw the office.

## Before opening a pull request

```sh
npm test
npm run build
npx playwright install chromium
node smoke.mjs
```

The smoke test starts an isolated server on port 4318. It needs no agent credentials. CI runs on Windows, macOS and Linux.

Explain the user-visible change and list checks you ran. For UI work include screenshots from sample runs. Use invented task names and paths in test data. Never attach bridge URLs, credentials or raw agent logs to issues or pull requests.
