import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Plus,
  Minus,
  Maximize,
  RotateCcw,
  Play,
  Pause,
  ChevronDown,
  ChevronRight,
  ListTree,
  X,
  Radio,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { Portrait, Scene, type Action } from "./room";
import "@fontsource-variable/manrope";
import "./style.css";
import "./pixel.css";
import { Sprite, type SymbolName } from "./sprites";
import { Company } from "./Company";
import { Neighborhood } from "./neighborhood";
import { solo, team } from "./samples";
import { clock, Timeline, upperBound } from "./timeline";
import { useSession } from "./sessions";
const names = ["Solo demo", "Team demo", "Live office"];
function App() {
  const [mode, setMode] = useState(2),
    [time, setTime] = useState(0),
    [playing, setPlaying] = useState(false),
    [speed, setSpeed] = useState(1),
    [zoom, setZoom] = useState(1),
    [wide, setWide] = useState(false),
    [who, setWho] = useState("Pixel"),
    [open, setOpen] = useState<Action>(),
    [modal, setModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const { live, bridge, elapsed, connected, liveTime } = useSession();
  const sample = mode !== 2;
  const provider = "Live office";
  const active = !sample && connected;

  const events = mode === 0 ? solo : team;
  const duration = 30;
  const count = sample ? upperBound(events, time) : 0;
  const demo = React.useMemo(
    () => Timeline.replay(events, count),
    [events, count],
  );
  const { past, byAgent, agents, floors } = sample ? demo : live;
  const waiting = !sample && !past.length;
  const [limit, setLimit] = useState(100);
  useEffect(() => setLimit(100), [mode, who, wide]);
  useEffect(() => {
    if (mode === 2) setTime((t) => Math.max(t, elapsed));
  }, [elapsed, mode]);
  const agent = agents.includes(who) ? who : agents[0] || provider;
  const mine = byAgent.get(agent) ?? [];
  const list = wide ? past : mine;
  const latest = (wide ? past : mine).at(-1);
  const age = latest ? Math.max(0, Math.floor(time - latest.at)) : 0;
  const lastUpdate =
    age < 10
      ? "Last update just now"
      : age < 60
        ? "Last update " + age + "s ago"
        : "Last update " + Math.floor(age / 60) + "m ago";
  const project = mine.findLast((e) => e.project)?.project;
  useEffect(() => {
    if (!playing && !active) return;
    let previous = performance.now();
    const id = setInterval(() => {
      const now = performance.now(),
        dt = (now - previous) / 1000;
      previous = now;
      setTime((v) =>
        active ? liveTime() : Math.min(v + dt * speed, duration),
      );
    }, 40);
    return () => clearInterval(id);
  }, [playing, active, speed, duration, liveTime]);
  useEffect(() => {
    if (sample && time >= duration) setPlaying(false);
  }, [time, sample, duration]);
  function change(n: number) {
    if (n === 2) {
      setTime(liveTime());
      setPlaying(false);
      setWide(false);
      setOpen(undefined);
      setZoom(1);
      setMode(2);
      return;
    }

    setMode(n);
    setWho("Pixel");
    setTime(0);
    setWide(n === 1);
    setPlaying(true);
    setOpen(undefined);
    setZoom(1);
  }

  function focus(name: string) {
    setWho(name);
    setWide(false);
    setZoom(1);
    setOpen(undefined);
  }
  function stepEvent(direction: number) {
    const target =
      direction < 0
        ? events.findLast((e) => e.at < time)
        : events.find((e) => e.at > time);
    setTime(target?.at ?? (direction < 0 ? 0 : duration));
    setPlaying(false);
    setOpen(undefined);
  }
  const agentIndex = Math.max(0, agents.indexOf(agent));
  const eventIcons: Record<string, SymbolName> = {
    read: "read",
    edit: "edit",
    test: "test",
    command: "test",
    delegate: "company",
  };
  return (
    <>
      <header>
        <strong>
          <i className="brand">
            <Portrait index={0} />
          </i>
          Agent Office
        </strong>
        <nav className="view" aria-label="View">
          <button aria-pressed={!wide} onClick={() => setWide(false)}>
            <Sprite name="office" /> Office
          </button>
          <button aria-pressed={wide} onClick={() => setWide(true)}>
            <Sprite name="company" /> Company
          </button>
        </nav>
        <div className="connections">
          {" "}
          <span className="local">
            <i />
            Local
          </span>
          <button
            className="accent"
            onClick={() => {
              setModal(true);
              setCopied(false);
            }}
          >
            <Radio />
            Sources
          </button>
        </div>
      </header>
      <main>
        <Neighborhood />
        <section aria-label="Office viewer">
          <div className="picker">
            {sample ? <Sprite name="replay" /> : <Radio />}
            <select
              aria-label="Session"

              value={mode}
              onChange={(e) => change(+e.target.value)}
            >
              {names.map((n, i) => (
                <option key={n} value={i}>
                  {n}
                </option>
              ))}
            </select>
            <ChevronDown size={14} />
          </div>

          {!wide && (
            <div className="tools">
              {[
                [Minus, -0.15],
                [Plus, 0.15],
                [Maximize, 0],
              ].map(([Icon, val]: any) => (
                <button
                  key={val}
                  aria-label={
                    val === 0 ? "Fit view" : val > 0 ? "Zoom in" : "Zoom out"
                  }
                  onClick={() => {
                    if (!val) {
                      setZoom(1);
                      setWide(false);
                    } else if (zoom < 0.8 && val < 0) setWide(true);
                    else setZoom(Math.min(1.8, Math.max(0.65, zoom + val)));
                  }}
                >
                  <Icon />
                </button>
              ))}
            </div>
          )}
          {wide ? (
            <Company
              floors={floors}
              agents={agents}
              byAgent={byAgent}
              time={time}
              focus={focus}
            />
          ) : (
            <div className="scene" key={agent}>
              <Scene time={time} events={mine} index={agentIndex} zoom={zoom} />
            </div>
          )}
          {sample ? (
            <div className="dock">
              <div className="transport">
                <button
                  title="Restart"
                  aria-label="Restart"
                  onClick={() => {
                    setTime(0);
                    setPlaying(true);
                    setOpen(undefined);
                  }}
                >
                  <RotateCcw />
                </button>
                <button
                  title="Previous event"
                  aria-label="Previous event"
                  onClick={() => stepEvent(-1)}
                  disabled={time === 0}
                >
                  <SkipBack fill="currentColor" />
                </button>
                <button
                  className="play"
                  aria-label={playing ? "Pause" : "Play"}
                  title={playing ? "Pause" : "Play"}
                  onClick={() => {
                    if (time >= duration) setTime(0);
                    setPlaying(!playing);
                  }}
                >
                  {playing ? (
                    <Pause fill="currentColor" />
                  ) : (
                    <Play fill="currentColor" />
                  )}
                </button>
                <button
                  title="Next event"
                  aria-label="Next event"
                  onClick={() => stepEvent(1)}
                  disabled={time >= duration}
                >
                  <SkipForward fill="currentColor" />
                </button>
              </div>
              <span className="timeReadout">{clock(time)}</span>
              <div className="rail">
                <input
                  aria-label="Replay time"
                  type="range"
                  min={0}
                  max={duration}
                  step={0.05}
                  value={time}
                  style={{
                    background:
                      "linear-gradient(to right,var(--accent) " +
                      (time / duration) * 100 +
                      "%, #d6c5b2 0)",
                  }}
                  onChange={(e) => {
                    setTime(+e.target.value);
                    setPlaying(false);
                    setOpen(undefined);
                  }}
                />
                <div className="marks" aria-hidden="true">
                  {events.map((event, index) => (
                    <i
                      key={index}
                      className={event.status || event.kind}
                      style={{ left: (event.at / duration) * 100 + "%" }}
                    />
                  ))}
                </div>
              </div>
              <span className="duration">{clock(duration)}</span>
              <button
                title="Playback speed"
                className="speed"
                onClick={() => setSpeed(speed === 2 ? 0.5 : speed * 2)}
              >
                {speed}×
              </button>
            </div>
          ) : (
            <div className="dock liveDock">
              <Radio />
              {!connected
                ? "Reconnecting to the viewer…"
                : waiting
                  ? "Waiting for first activity"
                  : lastUpdate}
            </div>
          )}
        </section>
        <aside>
          <div className="summary">
            <div className="taskHeading">
              <div>
                <small className={sample ? "sample" : "live"}>
                  <i />
                  {sample
                    ? "Sample demo"
                    : waiting
                      ? connected
                        ? "Waiting for first activity"
                        : "Reconnecting…"
                      : active
                        ? "Viewer connected"
                        : "Reconnecting…"}
                </small>
                <h1>{sample ? "Fix cart total" : provider}</h1>
              </div>
              <div className="taskArt">
                <Sprite name={sample ? "cart" : "test"} />
              </div>
            </div>
            <div className={"profile skin" + (agentIndex % 3)}>
              <i>
                {wide ? (
                  <Sprite name="company" />
                ) : (
                  <Portrait index={agentIndex} />
                )}
              </i>
              <div>
                <b>
                  {wide ? "Company" : waiting ? "Waiting for an agent" : agent}
                </b>
                <p>
                  {wide
                    ? agents.length + " agents"
                    : mine.at(-1)?.label || "Waiting for events"}
                </p>
                {!wide && project && <p className="projectName">{project}</p>}
                {!wide && !waiting && (
                  <p className="modelName">
                    Model ·{" "}
                    {mine.findLast((e) => e.model)?.model || "Not reported"}
                  </p>
                )}
              </div>
            </div>
          </div>
          {!waiting && (
            <div className="title">
              <ListTree />
              Activity timeline<span>{list.length}</span>
            </div>
          )}
          <div className="feed">
            {waiting && (
              <div className="welcome">
                <h2>See your agent at work</h2>
                <p>
                  {connected
                    ? "Send a task to your agent in your usual editor or terminal. When it reports an action, its robot will appear here."
                    : "The local viewer is reconnecting. Your agent can keep working in its own app."}
                </p>
                <button type="button" onClick={() => setModal(true)}>
                  Which agents can I watch?
                </button>
              </div>
            )}
            {list
              .slice(-limit)
              .reverse()
              .map((e, i) => {
                const bad = e.status === "failed";
                const ok = e.status === "passed";
                const symbol = bad
                  ? "failed"
                  : ok
                    ? "passed"
                    : eventIcons[e.kind] || "start";
                return (
                  <button
                    className={
                      (i ? "" : "latest ") +
                      (bad ? "bad" : ok ? "good" : e.kind)
                    }
                    aria-expanded={open === e}
                    key={list.length - i}
                    onClick={() => {
                      focus(e.agent);
                      setOpen(open === e ? undefined : e);
                      if (sample) setPlaying(false);
                    }}
                  >
                    <i>
                      <Sprite name={symbol} />
                    </i>
                    <div>
                      {wide && <p>{e.agent}</p>}
                      <b>{e.label}</b>
                      {(open === e || bad || ok) && e.detail && (
                        <p>{e.detail}</p>
                      )}
                      {open === e && !e.detail && (
                        <p>No further details reported.</p>
                      )}
                    </div>
                    <time>{clock(e.at)}</time>
                    <ChevronRight size={14} />
                  </button>
                );
              })}
            {list.length > limit && (
              <button onClick={() => setLimit((n) => n + 100)}>
                Show older events
              </button>
            )}
          </div>
          {active && !waiting ? (
            <button
              className="switch"
              onClick={() =>
                wide ? focus(past.at(-1)?.agent || provider) : setWide(true)
              }
            >
              <Sprite name={wide ? "office" : "company"} />
              {wide
                ? "View latest agent"
                : agents.length +
                  (agents.length === 1 ? " agent" : " agents") +
                  " · View company"}
              <ChevronRight />
            </button>
          ) : (
            <button
              className="switch"

              onClick={() => change(mode === 0 ? 1 : 0)}
            >
              <span className="crew" aria-hidden="true">
                {mode === 0 && <Portrait index={1} />}
                <Portrait index={0} />
                {mode === 0 && <Portrait index={2} />}
              </span>
              {mode === 0
                ? "Watch team demo"
                : waiting
                  ? "Try demo"
                  : "Watch solo demo"}
              <ChevronRight />
            </button>
          )}
        </aside>
      </main>
      {modal && (
        <div className="overlay">
          <form
            role="dialog"
            aria-modal="true"
            aria-label="Live sources"
            onSubmit={(e) => e.preventDefault()}
            onKeyDown={(e) => {
              if (e.key === "Escape") setModal(false);
            }}
          >
            <button
              autoFocus
              className="close"
              type="button"
              aria-label="Close"
              onClick={() => setModal(false)}
            >
              <X />
            </button>
            <h1>Live sources</h1>
            <p>
              Keep working in your editor or terminal. This viewer watches new
              activity across local projects on this computer.
            </p>
            <p>
              <b>Codex · Claude Code · Gemini CLI · OpenCode</b>
            </p>
            <p>
              Activity appears when your agent updates a supported local session
              file or database. Remote workspaces need a bridge.
            </p>
            <details>
              <summary>Another tool or a remote workspace</summary>
              <p>
                If your agent runs over SSH, in WSL, or in a container, you can
                run Agent Office there and forward port 4317 to your browser. If
                your tool can send events, copy the bridge link and follow the
                README to connect it.
              </p>
              <button
                type="button"
                className="accent"
                disabled={!bridge}
                onClick={async () => {
                  await navigator.clipboard.writeText(bridge);
                  setCopied(true);
                }}
              >
                {copied ? "URL copied" : "Copy bridge URL"}
              </button>
            </details>
          </form>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
