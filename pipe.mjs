import { createInterface } from "node:readline";
import { adapter, bridgeEvent } from "./events.mjs";
const url = new URL(process.env.OFFICE_URL);
if (
  url.origin.split(":").slice(0, 2).join(":") !== "http://127.0.0.1" ||
  !url.pathname.startsWith("/events/")
)
  throw Error("Expected a local Agent Office bridge URL");
const source = process.argv[2];
const parse = source ? adapter(source) : (event) => [bridgeEvent(event)];
for await (const line of createInterface({ input: process.stdin })) {
  if (!line.trim()) continue;
  for (const event of parse(JSON.parse(line))) {
    if (!event) throw Error("Invalid office event");
    const res = await fetch(url, {
      method: "POST",
      redirect: "error",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(event),
    });
    if (!res.ok) throw Error("Bridge rejected event: " + res.status);
  }
}
