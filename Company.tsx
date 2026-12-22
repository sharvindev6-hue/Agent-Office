import { useState } from "react";
import { Rooftop } from "./neighborhood";
import { ChevronDown } from "lucide-react";
import { Scene, type Action } from "./room";

type Props = {
  floors: Map<string, string[]>;
  agents: string[];
  byAgent: Map<string, Action[]>;
  time: number;
  focus: (agent: string) => void;
};

const floorSize = 6;

export function Company({ floors, agents, byAgent, time, focus }: Props) {
  const [selection, select] = useState<string>();
  const levels = [...floors].flatMap(([parent, team]) =>
    Array.from({ length: Math.ceil(team.length / floorSize) }, (_, index) => ({
      id: JSON.stringify([parent, index]),
      label:
        (parent
          ? parent + "’s team"
          : team.length === 1
            ? "Lead office"
            : "Lead offices") +
        (team.length > floorSize ? " · " + (index + 1) : ""),
      occupants: team.slice(index * floorSize, (index + 1) * floorSize),
    })),
  );
  const current =
    levels.find((level) => level.id === selection) ??
    levels.find((level) => level.occupants.length > 1) ??
    levels[0];

  return (
    <div className="companyScroll">
      {levels.length ? (
        <div className="cutaway">
          <Rooftop />
          {levels.map(({ id, label, occupants }, floorIndex) => (
            <article className="companyFloor" key={id}>
              <button
                className="floorSign"
                aria-expanded={id === current?.id}
                onClick={() => select(id)}
              >
                <b aria-label={"Floor " + (levels.length - floorIndex)}>
                  {levels.length - floorIndex}F
                </b>
                <strong>{label}</strong>
                <span>
                  {occupants.length}{" "}
                  {occupants.length === 1 ? "office" : "offices"}
                </span>
                <ChevronDown />
              </button>
              {id === current?.id && (
                <div className="floorInterior">
                  <div className="stairwell" aria-hidden="true">
                    <i />
                    <i />
                  </div>
                  <div className="floorRooms" data-count={occupants.length}>
                    {occupants.map((name) => {
                      const events = byAgent.get(name) ?? [];
                      const index = agents.indexOf(name);
                      const project = events.findLast(
                        (e) => e.project,
                      )?.project;
                      return (
                        <button
                          className="officeDoor"
                          key={name}
                          onClick={() => focus(name)}
                        >
                          <Scene
                            company
                            time={time}
                            zoom={1}
                            events={events}
                            index={index}
                          />
                          <span className={"doorSign skin" + (index % 3)}>
                            <b>{name}</b>
                            {project && (
                              <span className="projectName">{project}</span>
                            )}
                            <span>{events.at(-1)?.label}</span>
                            <span>
                              Model ·{" "}
                              {events.findLast((e) => e.model)?.model ||
                                "Not reported"}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </article>
          ))}
          <div className="buildingBase" aria-hidden="true">
            <i />
            <i />
          </div>
        </div>
      ) : (
        <p className="companyEmpty">Waiting for the first reported agent.</p>
      )}
    </div>
  );
}
