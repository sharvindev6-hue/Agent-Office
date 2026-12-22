export type Action = {
  at: number;
  agent: string;
  kind:
    | "start"
    | "read"
    | "edit"
    | "test"
    | "delegate"
    | "command"
    | "end"
    | "unknown";
  label: string;
  detail?: string;
  status?: "passed" | "failed";
  parent?: string;
  task?: string;
  model?: string;
  project?: string;
};

export function upperBound(events: Action[], time: number) {
  let lo = 0,
    hi = events.length;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (events[mid].at <= time) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

export class Timeline {
  past: Action[] = [];
  byAgent = new Map<string, Action[]>();
  agents: string[] = [];
  floors = new Map<string, string[]>();
  private parents = new Map<string, string>();
  append(event: Action) {
    const { agent, parent } = event;
    let rows = this.byAgent.get(agent);
    if (!rows) {
      rows = [];
      this.byAgent.set(agent, rows);
      this.agents.push(agent);
    }
    if (parent && !this.parents.has(agent)) this.parents.set(agent, parent);
    const group = this.parents.get(agent) || "";
    if (!rows.length) {
      if (!this.floors.has(group)) this.floors.set(group, []);
      this.floors.get(group)!.push(agent);
    } else if (parent && !this.floors.get(group)?.includes(agent)) {
      this.floors.clear();
      for (const name of this.agents) {
        const key = this.parents.get(name) || "";
        if (!this.floors.has(key)) this.floors.set(key, []);
        this.floors.get(key)!.push(name);
      }
    }
    rows.push(event);
    // Hold a small live window and keep the latest task, station and test result.
    if (rows.length > 105) {
      const older = rows.splice(0, rows.length - 100);
      const keep = new Set([
        older.find((e) => e.parent),
        older.findLast((e) => e.task),
        older.findLast((e) => e.model),
        older.findLast((e) => e.project),
        older.findLast((e) =>
          ["start", "read", "edit", "test"].includes(e.kind),
        ),
        older.findLast((e) => e.kind === "test" && e.status),
      ]);
      rows.unshift(...older.filter((e) => keep.has(e)));
    }
    this.past.push(event);
    if (this.past.length > 500) this.past.shift();
  }
  snapshot() {
    return [...this.byAgent.values()].flat().sort((a, b) => a.at - b.at);
  }
  static replay(events: Action[], count: number) {
    const timeline = new Timeline();
    for (let i = 0; i < count; i++) timeline.append(events[i]);
    return timeline;
  }
}
export function clock(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return [minutes, Math.floor(seconds % 60)]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
