import express from "express";
import { randomUUID } from "node:crypto";
import { Timeline } from "./timeline.ts";
import { bridgeEvent } from "./events.mjs";
import { observe } from "./observe.mjs";
const key = randomUUID();
const viewers = new Set();
const timeline = new Timeline();
const start = performance.now();
function send(action) {
  const event = { ...action, at: (performance.now() - start) / 1000 };
  timeline.append(event);
  for (const viewer of viewers) viewer.write(JSON.stringify(event) + "\n");
}
const app = express(),
  port = Number(process.env.PORT || 4317),
  host = "127.0.0.1:" + port,
  url = "http://" + host;

app.use((req, res, next) => {
  if (
    req.headers.host !== host ||
    (req.headers.origin && req.headers.origin !== url)
  )
    return res.sendStatus(403);
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'",
  );
  next();
});
app.use(express.static("dist"), express.json({ limit: "64kb" }));
app.post("/events/:key", (req, res) => {
  if (key !== req.params.key) return res.sendStatus(404);
  const event = bridgeEvent(req.body);
  if (!event) return res.sendStatus(400);
  send(event);
  res.sendStatus(202);
});
app.use("/api", (req, res, next) =>
  req.headers["x-office"] === "local" && req.headers.origin === url
    ? next()
    : res.sendStatus(403),
);
app.use("/api", (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

app.post("/api/live", (_req, res) => {
  res.set("X-Bridge", url + "/events/" + key);
  res.set("X-Elapsed", String((performance.now() - start) / 1000));
  res.type("application/x-ndjson");
  res.flushHeaders();
  viewers.add(res);
  res.on("close", () => viewers.delete(res));
  for (const event of timeline.snapshot())
    res.write(JSON.stringify(event) + "\n");
});
await observe(send);
app.listen(port, "127.0.0.1", () => console.log(url));
