import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const root = mkdtempSync(join(tmpdir(), "office-"));
import { spawn } from "node:child_process";
import { once } from "node:events";
const child = spawn(process.execPath, ["server.mjs"], {
  stdio: ["ignore", "pipe", "inherit"],
  env: {
    ...process.env,
    PORT: "4318",
    CODEX_HOME: root,
    CLAUDE_CONFIG_DIR: root,
    GEMINI_CLI_HOME: root,
    XDG_DATA_HOME: root,
  },
});
try {
  await Promise.race([
    once(child.stdout, "data"),
    once(child, "exit").then(() => {
      throw Error("Server failed to start");
    }),
  ]);
  const origin = "http://127.0.0.1:4318";
  const post = (path, data = {}) =>
    fetch(origin + "/api/" + path, {
      method: "POST",
      headers: {
        origin,
        "X-Office": "local",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });
  for (const path of ["run", "prompt", "stop", "history"]) {
    if ((await post(path)).status !== 404)
      throw Error("Unexpected endpoint " + path);
  }
  process.env.OFFICE_TEST = "1";
  await import("./check.mjs");
} finally {
  if (child.exitCode === null && child.signalCode === null) {
    const exit = once(child, "exit");
    child.kill();
    await exit;
  }
  rmSync(root, { recursive: true, force: true });
}
