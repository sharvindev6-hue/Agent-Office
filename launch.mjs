import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const cwd = fileURLToPath(new URL(".", import.meta.url));
const url = "http://127.0.0.1:" + Number(process.env.PORT || 4317);
const windows = process.platform === "win32";

function openViewer() {
  const opener = windows
    ? "explorer.exe"
    : process.platform === "darwin"
      ? "open"
      : "xdg-open";
  console.log("Agent Office is available at " + url);
  const browser = spawn(opener, [url], { stdio: "ignore", windowsHide: true });
  browser.on("error", () => {});
}

async function npm(args) {
  const child = windows
    ? spawn("npm.cmd", args, { cwd, stdio: "inherit", shell: true })
    : spawn("npm", args, { cwd, stdio: "inherit" });
  const [code] = await once(child, "exit");
  if (code !== 0) throw Error("npm " + args.join(" ") + " failed");
}

async function running() {
  try {
    const response = await fetch(url + "/api/live", {
      method: "POST",
      headers: { origin: url, "x-office": "local" },
      signal: AbortSignal.timeout(700),
    });
    await response.body?.cancel();
    return response.ok && response.headers.has("x-bridge");
  } catch {
    return false;
  }
}

try {
  if (await running()) {
    openViewer();
  } else {
    if (
      !existsSync(new URL("node_modules/.package-lock.json", import.meta.url))
    )
      await npm(["ci"]);
    await npm(["run", "build"]);
    const server = spawn(process.execPath, ["server.mjs"], {
      cwd,
      stdio: ["inherit", "pipe", "inherit"],
    });
    server.stdout.pipe(process.stdout);
    const exit = once(server, "exit");
    await Promise.race([
      once(server.stdout, "data"),
      exit.then(() => {
        throw Error("The local server could not start");
      }),
    ]);
    if (!(await running())) throw Error("The local viewer did not respond");
    openViewer();
    const [code] = await exit;
    process.exitCode = code || 0;
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
