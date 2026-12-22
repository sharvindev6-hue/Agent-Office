import { useMemo, useRef, useLayoutEffect } from "react";
import { studio, drawBot, drawAction, project, W, H } from "./pixels";
import "@fontsource/pixelify-sans/latin-600.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
export function Portrait({ index }: { index: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    ctx.clearRect(0, 0, 48, 48);
    drawBot(ctx, index % 3, 24, 55, 0, false);
  }, [index]);
  return (
    <canvas
      aria-hidden="true"
      ref={ref}
      width="48"
      height="48"
      style={{ width: "92%", height: "92%", imageRendering: "pixelated" }}
    />
  );
}
import type { Action } from "./timeline";
export type { Action } from "./timeline";

export function Scene({
  events,
  time,
  index,
  zoom,
  company = false,
}: {
  events: Action[];
  time: number;
  index: number;
  zoom: number;
  company?: boolean;
}) {
  const style = index % 3;
  const positions: Record<string, number[]> = {
    start: [98, 99],
    edit: [65, style === 1 ? 137 : 49],
    read: [41, style === 1 ? 39 : 143],
    test: [style === 2 ? 96 : 125, 52],
  };
  const report = events.at(-1);
  const [last, previous, result] = useMemo(() => {
    const moves = events.filter((e) => Object.hasOwn(positions, e.kind));
    return [
      moves.at(-1),
      moves.at(-2),
      moves.findLast((e) => e.kind === "test" && e.status)?.status,
    ] as const;
  }, [events, report, style]);
  const editing = report?.kind === "edit";
  const base = useMemo(
    () => studio(style, result, editing),
    [style, result, editing],
  );
  const canvas = useRef<HTMLCanvasElement>(null);
  const p = positions[last?.kind || "start"],
    q = positions[previous?.kind || "start"];
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const t =
    reducedMotion || q === p
      ? 1
      : Math.max(0, Math.min(1, (time - (last?.at ?? -2)) / 1.25));
  const [x, y] = project(
    q[0] +
      (p[0] - q[0]) * t +
      (q === positions.read || p === positions.read
        ? 17 * Math.sin(t * Math.PI)
        : 0),
    q[1] + (p[1] - q[1]) * t,
  );
  const age = Math.max(0, time - (report?.at ?? -10));
  // Bound the animation window so quiet sessions hold their last pose.
  const effectAge = reducedMotion ? 5 : Math.min(age, 5);
  const phase = t < 1 ? Math.sin(t * Math.PI * 6) : 0;
  const typing =
    editing && effectAge < 3 && t === 1 ? Math.sin(effectAge * 18) : 0;
  const walking = t < 1;
  const actionKind = report?.kind;
  const actionStatus = report?.status;
  const sit = last?.kind === "edit" && t === 1;
  useLayoutEffect(() => {
    const ctx = canvas.current!.getContext("2d")!;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (style === 2) {
      ctx.translate(W, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(base, 0, 0);
    if (report)
      drawBot(
        ctx,
        style,
        x,
        y,
        phase,
        sit,
        index > 2
          ? ["#f97fa1", "#ffee77", "#6ebaff", "#9ce666"][index % 4]
          : undefined,
        typing,
      );
    if (walking || effectAge < 5) {
      drawAction(
        ctx,
        x,
        y,
        walking,
        effectAge,
        actionKind,
        actionStatus,
        typing,
      );
    }
    ctx.restore();
  }, [
    base,
    x,
    y,
    phase,
    sit,
    index,
    style,
    walking,
    effectAge,
    actionKind,
    actionStatus,
    report,
    typing,
  ]);
  const center = style === 2 ? W - x : x;
  const line =
    report?.kind === "delegate"
      ? report.task || report.label
      : report?.kind === "start" && report.detail
        ? report.detail
        : report?.label;
  return (
    <div className="pixelFrame">
      <div
        className="pixelWorld"
        style={{
          transform: "scale(" + zoom + ")",
          transformOrigin:
            (center / W) * 100 + "% " + ((y - 49) / H) * 100 + "%",
        }}
      >
        <canvas
          ref={canvas}
          width={W}
          height={H}
          role="img"
          aria-label={
            (report?.agent || "Empty desk") +
            " in the " +
            ["sunset studio", "garden workshop", "night lab"][style]
          }
        />
        <div aria-hidden="true" className={"roomLights lights" + style}>
          {[1, 5, 9, 13, 17, 21].map((i) => {
            const y =
              24 + i * 3.5 + Math.floor(9 * Math.abs(Math.sin(i * 0.27)));
            return (
              <i
                key={i}
                style={{
                  left: ((199 + i * 7) / W) * 100 + "%",
                  top: (y / H) * 100 + "%",
                  animationDelay: -i * 0.81 + "s",
                }}
              />
            );
          })}
          {style !== 2 &&
            [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => {
              const band = i % 3;
              const depth = 10 + ((i * 17) % 58);
              const x = 116 + band * 26 + depth * 0.69 - (style === 1 ? 68 : 0);
              const y = 79 - band * 13 + depth + (style === 1 ? 34 : 0);
              return (
                <b
                  key={i}
                  style={{
                    left: (x / W) * 100 + "%",
                    top: (y / H) * 100 + "%",
                    animationDelay: -i * 1.73 + "s",
                  }}
                />
              );
            })}
        </div>
        {line && (
          <output
            className={"speech skin" + style}
            style={{
              left: (center / W) * 100 + "%",
              bottom:
                (1 - (y - (sit ? 64 : style === 2 ? 51 : 59)) / H) * 100 + "%",
            }}
          >
            {!company && <b>{report?.agent}</b>}
            <span>{line}</span>
          </output>
        )}
      </div>
    </div>
  );
}
