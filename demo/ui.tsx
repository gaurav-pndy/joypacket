import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

/* ---------- position picker: a tiny screen with dots on its edges ---------- */

const POSITION_XY: Record<string, [number, number]> = {
  "top-left": [18, 0],
  "top-center": [50, 0],
  "top-right": [82, 0],
  "bottom-left": [18, 100],
  "bottom-center": [50, 100],
  "bottom-right": [82, 100],
  "left-top": [0, 24],
  "left-center": [0, 50],
  "left-bottom": [0, 76],
  "right-top": [100, 24],
  "right-center": [100, 50],
  "right-bottom": [100, 76],
};

export function PositionPicker<T extends string>({
  value,
  onChange,
  label = "Position",
}: {
  value: T;
  onChange: (next: T) => void;
  label?: string;
}) {
  return (
    <div className="posmap" role="radiogroup" aria-label={label}>
      <span className="posmap__hint">your screen</span>
      {(Object.keys(POSITION_XY) as T[]).map((name) => {
        const [x, y] = POSITION_XY[name];
        return (
          <button
            key={name}
            type="button"
            role="radio"
            aria-checked={value === name}
            aria-label={name.replace("-", " ")}
            title={name.replace("-", " ")}
            className={value === name ? "is-on" : ""}
            style={{ left: `${x}%`, top: `${y}%` }}
            onClick={() => onChange(name)}
          />
        );
      })}
    </div>
  );
}

/* ---------- small form pieces ---------- */

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: readonly T[];
  onChange: (next: T) => void;
  label: string;
}) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          role="radio"
          aria-checked={value === option}
          className={value === option ? "is-on" : ""}
          onClick={() => onChange(option)}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

export function Field({
  label,
  value,
  children,
  htmlFor,
}: {
  label: string;
  value?: ReactNode;
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className="field">
      <div className="field__top">
        <label htmlFor={htmlFor}>{label}</label>
        {value !== undefined && <output>{value}</output>}
      </div>
      {children}
    </div>
  );
}

export function Slider({
  id,
  label,
  value,
  min,
  max,
  step,
  format = String,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format?: (n: number) => string;
  onChange: (n: number) => void;
}) {
  return (
    <Field label={label} value={format(value)} htmlFor={id}>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </Field>
  );
}

export function Switch({
  checked,
  onChange,
  children,
  note,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  children: ReactNode;
  note?: string;
}) {
  return (
    <label className="switch">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="switch__track" aria-hidden="true" />
      <span className="switch__text">
        {children}
        {note && <small>{note}</small>}
      </span>
    </label>
  );
}

export function Group({
  title,
  children,
  open = true,
}: {
  title: string;
  children: ReactNode;
  open?: boolean;
}) {
  return (
    <details className="group" open={open}>
      <summary>{title}</summary>
      <div className="group__body">{children}</div>
    </details>
  );
}

/* ---------- copyable code ---------- */

export function CodeBlock({ code, title }: { code: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard can be blocked; the text is selectable anyway */
    }
  };

  return (
    <figure className="code">
      <figcaption>
        <span>{title}</span>
        <button type="button" onClick={copy}>
          {copied ? "Copied ✓" : "Copy"}
        </button>
      </figcaption>
      <pre tabIndex={0}>
        <code>{code}</code>
      </pre>
    </figure>
  );
}

/** Where on the window a position name puts things: top, bottom, left or right. */
export function edgeOf(position: string): string {
  return position.split("-")[0];
}

/** Controls go on the opposite side from the component, so nothing hides behind them. */
export function sideFor(position: string): "left" | "right" {
  return position.includes("left") ? "right" : "left";
}

/** A JavaScript literal as you would type it: bare keys, one array item per line. */
function literal(value: unknown): string {
  if (Array.isArray(value)) {
    const items = value.map(literal);
    const flat = `[${items.join(", ")}]`;
    if (flat.length <= 40 && !flat.includes("\n")) return flat;
    return `[\n${items.map((i) => `  ${i.replace(/\n/g, "\n  ")},`).join("\n")}\n]`;
  }
  if (value && typeof value === "object") {
    return `{ ${Object.entries(value).map(([k, v]) => `${k}: ${literal(v)}`).join(", ")} }`;
  }
  return JSON.stringify(value);
}

/** Builds JSX text, leaving out anything that equals its default. */
export function jsx(name: string, props: Array<[string, unknown, unknown?]>): string {
  const parts: string[] = [];
  for (const [key, value, def] of props) {
    if (value === undefined || value === def || value === null && def === null) continue;
    if (value === true) parts.push(key);
    else if (typeof value === "string") parts.push(`${key}=${JSON.stringify(value)}`);
    else if (typeof value === "object") parts.push(`${key}={${literal(value).replace(/\n/g, "\n  ")}}`);
    else parts.push(`${key}={${String(value)}}`);
  }
  if (parts.length === 0) return `<${name} />`;
  const one = `<${name} ${parts.join(" ")} />`;
  if (one.length <= 64 && !one.includes("\n")) return one;
  return `<${name}\n${parts.map((p) => `  ${p}`).join("\n")}\n/>`;
}

/* ---------- a sprinkling of fixed stars for the night stage ---------- */

export function Starfield({ count = 90 }: { count?: number }) {
  const shadows = useMemo(() => {
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const out: string[] = [];
    for (let i = 0; i < count; i++) {
      const x = (rand() * 100).toFixed(2);
      const y = (rand() * 100).toFixed(2);
      const a = (0.12 + rand() * 0.45).toFixed(2);
      out.push(`${x}vw ${y}vh 0 rgba(255,244,214,${a})`);
    }
    return out.join(",");
  }, [count]);
  return <i className="starfield" aria-hidden="true" style={{ boxShadow: shadows }} />;
}
