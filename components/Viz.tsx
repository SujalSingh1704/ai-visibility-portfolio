/**
 * Small, dependency-free chart and card primitives. Everything renders on the server as plain
 * HTML/SVG, so the charts are crawlable, need no JavaScript and keep the page fast.
 */

export function StatCard({ label, value, note, tone }: { label: string; value: React.ReactNode; note?: React.ReactNode; tone?: "ok" | "bad" | "warn" }) {
  const toneClass = tone === "ok" ? "text-ok" : tone === "bad" ? "text-bad" : tone === "warn" ? "text-warn" : "";
  return (
    <div className="rounded-3xl bg-soft p-5">
      <p className="text-xs text-muted">{label}</p>
      <p className={`mt-2 break-words text-xl font-normal tracking-tight tabular-nums ${toneClass}`}>{value}</p>
      {note ? <p className="mt-1.5 text-xs leading-relaxed text-muted">{note}</p> : null}
    </div>
  );
}

export interface Segment {
  label: string;
  value: number;
  /** Tailwind background class for the segment. */
  className: string;
}

/** One horizontal bar split into segments, sized against `max` so several bars share a scale. */
export function StackedBar({ segments, max, height = "h-2.5" }: { segments: Segment[]; max: number; height?: string }) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  return (
    <div
      className={`flex ${height} overflow-hidden rounded-full bg-line/70`}
      role="img"
      aria-label={segments.map((s) => `${s.label}: ${s.value}`).join(", ")}
    >
      {segments.map((s) =>
        s.value > 0 ? <div key={s.label} className={s.className} style={{ width: `${(s.value / max) * 100}%` }} /> : null,
      )}
      {total < max ? <div className="flex-1" /> : null}
    </div>
  );
}

export function Legend({ items }: { items: { label: string; className: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          <span className={`inline-block size-2.5 rounded-full ${i.className}`} aria-hidden="true" />
          {i.label}
        </li>
      ))}
    </ul>
  );
}

/** Donut chart drawn with stroke-dasharray; segments go clockwise from 12 o'clock. */
export function Donut({
  segments,
  center,
  caption,
  size = 132,
}: {
  segments: { label: string; value: number; color: string }[];
  center: React.ReactNode;
  caption?: string;
  size?: number;
}) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  let offset = 0;
  return (
    <figure className="relative mx-auto" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" role="img" aria-label={segments.map((s) => `${s.label}: ${s.value}`).join(", ")}>
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--line)" strokeWidth="11" />
        {segments.map((s) => {
          const len = (s.value / total) * c;
          const el = (
            <circle
              key={s.label}
              cx="50"
              cy="50"
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth="11"
              strokeDasharray={`${Math.max(len - 1.2, 0)} ${c}`}
              strokeDashoffset={-offset}
            />
          );
          offset += len;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{center}</div>
      {caption ? <figcaption className="sr-only">{caption}</figcaption> : null}
    </figure>
  );
}

/** Ranked horizontal bars on a 0–100 scale with an optional reference line. */
export function ScoreBars({
  rows,
  reference,
}: {
  rows: { label: string; sub?: string; value: number; dim?: boolean; note?: string }[];
  reference?: { value: number; label: string };
}) {
  return (
    <div className="relative">
      <ul className="space-y-3.5">
        {rows.map((r) => (
          <li key={`${r.label}-${r.sub ?? ""}`} className="grid grid-cols-[minmax(0,9.5rem)_1fr_2.5rem] items-center gap-3 sm:grid-cols-[minmax(0,13rem)_1fr_2.5rem]">
            <span className="min-w-0 text-sm leading-tight">
              <span className="block truncate">{r.label}</span>
              {r.sub ? <span className="block truncate text-xs text-muted">{r.sub}</span> : null}
            </span>
            <span className="relative h-2.5 rounded-full bg-line/70">
              <span
                className={`absolute inset-y-0 left-0 rounded-full ${r.dim ? "bg-subtle/50" : "bg-fg"}`}
                style={{ width: `${r.value}%` }}
              />
              {reference ? (
                <span className="absolute -inset-y-1.5 w-px bg-accent" style={{ left: `${reference.value}%` }} aria-hidden="true" />
              ) : null}
            </span>
            <span className={`text-right text-sm tabular-nums ${r.dim ? "text-muted" : ""}`}>{r.value}</span>
          </li>
        ))}
      </ul>
      {reference ? (
        <p className="mt-4 flex items-center gap-2 text-xs text-muted">
          <span className="inline-block h-3 w-px bg-accent" aria-hidden="true" />
          {reference.label}
        </p>
      ) : null}
    </div>
  );
}

/** Small rounded label. */
export function Pill({ children, tone = "soft" }: { children: React.ReactNode; tone?: "soft" | "ink" | "accent" | "warn" | "ok" | "bad" }) {
  const cls = {
    soft: "bg-card text-muted ring-1 ring-line",
    ink: "bg-fg text-bg",
    accent: "bg-accent/10 text-accent",
    warn: "bg-warn/10 text-warn",
    ok: "bg-ok/10 text-ok",
    bad: "bg-bad/10 text-bad",
  }[tone];
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[0.7rem] font-medium ${cls}`}>{children}</span>;
}
