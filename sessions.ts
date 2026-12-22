import { useState, useEffect, useRef, useCallback } from "react";
import { Timeline } from "./timeline";

export function useSession() {
  const [live, setLive] = useState(() => new Timeline());
  const [bridge, setBridge] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [connected, setConnected] = useState(false);
  const clockBase = useRef(performance.now());
  const liveTime = useCallback(
    () => (performance.now() - clockBase.current) / 1000,
    [],
  );
  useEffect(() => {
    const controller = new AbortController();
    let retry: number;
    async function listen() {
      try {
        const response = await fetch("/api/live", {
          method: "POST",
          headers: { "X-Office": "local" },
          signal: controller.signal,
        });
        if (!response.ok) throw Error();
        const timeline = new Timeline();
        const offset = Number(response.headers.get("X-Elapsed"));
        clockBase.current = performance.now() - offset * 1000;
        setLive(timeline);
        setElapsed(offset);
        setBridge(response.headers.get("X-Bridge") || "");
        setConnected(true);
        let buffer = "";
        for await (const chunk of response.body!.pipeThrough(
          new TextDecoderStream(),
        )) {
          const lines = (buffer + chunk).split("\n");
          buffer = lines.pop()!;
          for (const line of lines) if (line) timeline.append(JSON.parse(line));
          setElapsed(timeline.past.at(-1)?.at ?? offset);
        }
      } catch {
        /* Retry when the local viewer comes back online. */
      }
      if (!controller.signal.aborted) {
        setConnected(false);
        setBridge("");
        retry = window.setTimeout(listen, 2000);
      }
    }
    void listen();
    return () => {
      controller.abort();
      clearTimeout(retry);
    };
  }, []);
  return { live, bridge, elapsed, connected, liveTime };
}
