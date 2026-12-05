import { Select, TextInput } from "@mantine/core";
import { useState } from "react";
import {
  type scoreTarget,
  zoneLabels,
  type TargetSelection,
  type TargetSize,
  type targetClubs,
} from "./practiceTarget";
import type { Unit, Shot } from "./data";

function DimensionInput({
  label,
  value,
  onChange,
  unit,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  unit: Unit;
}) {
  const scale = unit === "yd" ? 0.9144 : 1;
  const shown = Number((value / scale).toFixed(1));
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <TextInput
      label={`${label} (${unit})`}
      type="number"
      min="0.1"
      max="1000"
      step="0.1"
      value={draft ?? shown}
      onChange={(e) => {
        const raw = e.target.value;
        setDraft(raw);
        const n = Number(raw);
        if (n >= 0.1 && n <= 1000) onChange(n * scale);
      }}
      onBlur={() => setDraft(null)}
    />
  );
}

export function PracticeTargetControls({
  size,
  onSize,
  choice,
  onSet,
  onFirst,
  onSecond,
  results,
  selection,
  onSelectZone,
  unit,
}: {
  size: TargetSize;
  onSize: (s: TargetSize) => void;
  choice: ReturnType<typeof targetClubs>;
  onSet: (id: string) => void;
  onFirst: (id: string) => void;
  onSecond: (id: string) => void;
  results: {
    club: Shot;
    count: number;
    score: ReturnType<typeof scoreTarget>;
  }[];
  selection: TargetSelection | null;
  onSelectZone: (value: TargetSelection | null) => void;
  unit: Unit;
}) {
  const { sets, set, clubs, a, b } = choice;
  return (
    <section
      className="overhead-target-panel"
      aria-label="Practice target settings"
    >
      <div className="target-fields">
        {(["distance", "width", "depth"] as const).map((k) => (
          <DimensionInput
            key={k + unit}
            unit={unit}
            label={
              k === "distance"
                ? "Target distance"
                : k === "width"
                  ? "Width"
                  : "Depth"
            }
            value={size[k]}
            onChange={(v) => onSize({ ...size, [k]: v })}
          />
        ))}
      </div>
      <div className="target-fields">
        <Select
          label="Club set"
          data={sets}
          value={set ?? null}
          disabled={!sets.length}
          placeholder="Unavailable"
          allowDeselect={false}
          onChange={(value) => value && onSet(value)}
        />
        {[a, b].map((club, i) => (
          <Select
            key={i}
            label={`Club ${i + 1}`}
            disabled={!club}
            placeholder="Unavailable"
            allowDeselect={false}
            value={club?.club_id ?? null}
            data={clubs
              .filter((s) => i === 0 || s.club_id !== a?.club_id)
              .map((s) => ({ value: s.club_id, label: s.club_label }))}
            onChange={(value) => value && (i === 0 ? onFirst : onSecond)(value)}
          />
        ))}
      </div>
      <div className="target-results">
        {results.map(({ club, count, score }) => {
          const active =
            selection?.clubId === club.club_id ? selection.zone : null;
          const dates = new Map<string, number>();
          for (const s of active === null ? [] : score.zones[active]) {
            const date = s.session_date ?? "Undated";
            dates.set(date, (dates.get(date) ?? 0) + 1);
          }
          const maxMiss = Math.max(
            ...score.zones.map((shots, i) => (i === 4 ? 0 : shots.length)),
          );
          return (
            <div key={club.club_id}>
              <strong>{club.club_label}</strong>
              <span>
                {score.plotted
                  ? `${score.hits} of ${score.plotted} inside · ${Math.round((100 * score.hits) / score.plotted)}%`
                  : "No plottable shots"}
              </span>
              <small>
                {score.plotted} of {count} shots plotted · {score.dates}{" "}
                practice {score.dates === 1 ? "date" : "dates"}
              </small>
              {score.plotted > 0 && (
                <div
                  className="target-zone-grid"
                  role="group"
                  aria-label={club.club_label + " target zones"}
                >
                  {zoneLabels.map((label, i) => {
                    const n = score.zones[i].length;
                    return (
                      <button
                        type="button"
                        key={label}
                        disabled={!n}
                        aria-pressed={active === i}
                        className={
                          i === 4
                            ? "inside"
                            : n > 0 && n === maxMiss
                              ? "common-miss"
                              : ""
                        }
                        onClick={() =>
                          onSelectZone(
                            active === i
                              ? null
                              : { clubId: club.club_id, zone: i },
                          )
                        }
                      >
                        <span>{label}</span>
                        <strong>{n}</strong>
                      </button>
                    );
                  })}
                </div>
              )}
              {active !== null && (
                <details key={active} className="target-zone-dates">
                  <summary>{zoneLabels[active]} · shots by date</summary>
                  <ul>
                    {[...dates]
                      .sort(([a], [b]) => b.localeCompare(a))
                      .map(([date, n]) => (
                        <li key={date}>
                          {date} · {n} {n === 1 ? "shot" : "shots"}
                        </li>
                      ))}
                  </ul>
                </details>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
