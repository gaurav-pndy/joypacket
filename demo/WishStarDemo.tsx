import { useState } from "react";
import { PixelPet } from "../src/components/PixelPet/PixelPet";
import { WishStar } from "../src/components/WishStar/WishStar";
import {
  DEFAULT_GOLDEN_WISHES,
  DEFAULT_WISHES,
} from "../src/components/WishStar/defaults";
import { playArriveSound } from "../src/components/WishStar/sound";
import { safeHref } from "../src/components/WishStar/wishes";
import type {
  WishStarPath,
  WishStarPosition,
  WishStarTrail,
  WishStarWish,
} from "../src/components/WishStar/types";
import {
  CodeBlock,
  Field,
  Group,
  PositionPicker,
  Segmented,
  Slider,
  Starfield,
  Switch,
  edgeOf,
  jsx,
  sideFor,
} from "./ui";

const TRAILS: readonly WishStarTrail[] = [
  "sparkle",
  "comet",
  "rainbow",
  "pixel",
  "none",
];
const PATHS: readonly WishStarPath[] = ["arc", "straight", "wave"];
type Kind = "text" | "link" | "code";
const KINDS: readonly Kind[] = ["text", "link", "code"];

const kindOf = (w: WishStarWish): Kind =>
  typeof w === "string" ? "text" : w.href ? "link" : w.code ? "code" : "text";
const labelOf = (w: WishStarWish) => (typeof w === "string" ? w : w.text);
const detailOf = (w: WishStarWish) =>
  typeof w === "string" ? "" : (w.href ?? w.code ?? "");
const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);

export default function WishStarDemo() {
  const [position, setPosition] = useState<WishStarPosition>("right-center");
  const [trail, setTrail] = useState<WishStarTrail>("sparkle");
  const [path, setPath] = useState<WishStarPath>("arc");
  const [color, setColor] = useState("#ffd84d");
  const [size, setSize] = useState(18);
  const [rest, setRest] = useState(0.6);
  const [duration, setDuration] = useState(1900);
  const [sound, setSound] = useState(true);
  const [volume, setVolume] = useState(0.6);
  const [golden, setGolden] = useState(0.1);
  const [avoid, setAvoid] = useState(true);
  const [auto, setAuto] = useState(false);
  const [companion, setCompanion] = useState(
    () => !window.matchMedia("(max-width: 880px)").matches,
  );

  const [wishes, setWishes] = useState<WishStarWish[]>(DEFAULT_WISHES);
  const [goldenWishes, setGoldenWishes] = useState<WishStarWish[]>(
    DEFAULT_GOLDEN_WISHES,
  );

  const [kind, setKind] = useState<Kind>("text");
  const [text, setText] = useState("");
  const [target, setTarget] = useState("");
  const [isGolden, setIsGolden] = useState(false);
  const [error, setError] = useState("");
  const [granted, setGranted] = useState({ total: 0, golden: 0 });

  const side = sideFor(position);
  const edge = edgeOf(position);

  const addWish = () => {
    const t = text.trim();
    const x = target.trim();
    if (!t) return setError("Write the wish first.");
    let wish: WishStarWish = t;
    if (kind === "link") {
      const href = safeHref(x);
      if (!href)
        return setError(
          "Use https://…, mailto:, tel:, or a path like /pricing or #section.",
        );
      wish = { text: t, href };
    } else if (kind === "code") {
      if (!x) return setError("Enter the text that gets copied.");
      wish = { text: t, code: x };
    }
    (isGolden ? setGoldenWishes : setWishes)((c) => [...c, wish]);
    setText("");
    setTarget("");
    setError("");
  };

  const launch = () =>
    document.querySelector<HTMLButtonElement>(".jp-wish-star__button")?.click();

  const reset = () => {
    setPosition("right-center");
    setTrail("sparkle");
    setPath("arc");
    setColor("#ffd84d");
    setSize(18);
    setRest(0.6);
    setDuration(1900);
    setSound(true);
    setVolume(0.6);
    setGolden(0.1);
    setAvoid(true);
    setAuto(false);
    setWishes(DEFAULT_WISHES);
    setGoldenWishes(DEFAULT_GOLDEN_WISHES);
  };

  const code =
    `import { WishStar } from "joypacket/wish-star";\n\n` +
    jsx("WishStar", [
      ["position", position, "top-right"],
      ["trail", trail, "sparkle"],
      ["path", path, "arc"],
      ["color", color, "#ffd84d"],
      ["size", size, 18],
      ["restingOpacity", rest, 0.6],
      ["duration", duration, 1900],
      ["sound", sound, false],
      ["volume", sound ? volume : undefined, 0.6],
      ["goldenChance", golden, 0.1],
      ["avoid", avoid ? undefined : false],
      ["autoLaunchEvery", auto ? [8000, 14000] : undefined],
      ["wishes", same(wishes, DEFAULT_WISHES) ? undefined : wishes],
      [
        "goldenWishes",
        same(goldenWishes, DEFAULT_GOLDEN_WISHES) ? undefined : goldenWishes,
      ],
    ]);

  const row = (w: WishStarWish, i: number, gold: boolean) => {
    const k = kindOf(w);
    const remove = () =>
      (gold ? setGoldenWishes : setWishes)((c) => c.filter((_, j) => j !== i));
    return (
      <li key={`${gold}-${i}-${labelOf(w)}`} className={gold ? "is-gold" : ""}>
        <span className={`tag tag--${k}`}>
          {gold ? "✦" : k === "text" ? "txt" : k === "link" ? "↗" : "⧉"}
        </span>
        <span className="wishlist__text">
          {labelOf(w)}
          {detailOf(w) && <small>{detailOf(w)}</small>}
        </span>
        <button
          type="button"
          aria-label={`Remove “${labelOf(w)}”`}
          onClick={remove}
        >
          ×
        </button>
      </li>
    );
  };

  return (
    <div className="workspace" data-side={side}>
      <section className="stage stage--night" aria-label="Wish Star preview">
        <Starfield />
        <div className="stage__body">
          {/* <p className="kicker"><span className="dot" /> Live — this is the real component</p> */}
          <h1>
            Find the <em>little star</em> on the {edge} edge.
          </h1>
          <p className="lede">
            It is small on purpose, like an easter egg. Hover to wake it, click
            to send it flying.{" "}
            {golden > 0
              ? `About one launch in ${Math.max(1, Math.round(1 / golden))} is a golden one.`
              : "Golden stars are switched off."}
          </p>
          <div className="actions">
            <button type="button" className="solid big" onClick={launch}>
              ★ Launch it for me
            </button>
            <span className="stats">
              <span>
                wishes <b>{granted.total}</b>
              </span>
              <span>
                golden <b>{granted.golden}</b>
              </span>
            </span>
          </div>
          <CodeBlock title="your code" code={code} />
        </div>
      </section>

      <WishStar
        position={position}
        trail={trail}
        path={path}
        color={color}
        size={size}
        restingOpacity={rest}
        duration={duration}
        appearAfter={600}
        sound={sound}
        volume={volume}
        goldenChance={golden}
        avoid={avoid ? undefined : false}
        wishes={wishes}
        goldenWishes={goldenWishes}
        autoLaunchEvery={auto ? [8000, 14000] : null}
        onWish={(_, info) =>
          setGranted((g) => ({
            total: g.total + 1,
            golden: g.golden + (info.golden ? 1 : 0),
          }))
        }
      />
      {companion && <PixelPet pet="cat" position="bottom-center" size={84} />}

      <aside className="panel" aria-label="Wish Star controls">
        <Group title="Wishes">
          <ul className="wishlist">
            {wishes.map((w, i) => row(w, i, false))}
            {wishes.length === 0 && (
              <li className="empty">
                No wishes: the star flies without a message.
              </li>
            )}
          </ul>
          <form
            className="composer"
            onSubmit={(e) => {
              e.preventDefault();
              addWish();
            }}
          >
            <Segmented
              label="Wish type"
              value={kind}
              options={KINDS}
              onChange={(k) => {
                setKind(k);
                setError("");
              }}
            />
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={80}
              placeholder="The wish, e.g. “Get 10% off”"
              aria-label="Wish text"
            />
            {kind !== "text" && (
              <input
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder={
                  kind === "link"
                    ? "https://example.com/offer"
                    : "Text to copy, e.g. STARDUST"
                }
                aria-label={kind === "link" ? "Link address" : "Text to copy"}
                spellCheck={false}
              />
            )}
            <div className="composer__foot">
              <Switch checked={isGolden} onChange={setIsGolden}>
                Golden pool
              </Switch>
              <button type="submit" className="solid">
                Add wish
              </button>
            </div>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <p className="hint">
              {kind === "text" && "A plain message."}
              {kind === "link" &&
                "The wish becomes a link. Only safe addresses are accepted."}
              {kind === "code" &&
                "Clicking the wish copies this text to the clipboard."}
            </p>
          </form>
          <details
            className="sub"
            open={goldenWishes.length !== DEFAULT_GOLDEN_WISHES.length}
          >
            <summary>Golden wishes ({goldenWishes.length})</summary>
            <ul className="wishlist">
              {goldenWishes.map((w, i) => row(w, i, true))}
            </ul>
          </details>
          <button
            type="button"
            className="ghost"
            onClick={() => {
              setWishes(DEFAULT_WISHES);
              setGoldenWishes(DEFAULT_GOLDEN_WISHES);
            }}
          >
            Restore default wishes
          </button>
        </Group>

        <Group title="Look & flight">
          <PositionPicker value={position} onChange={setPosition} />
          <Field label="Trail">
            <Segmented
              label="Trail"
              value={trail}
              options={TRAILS}
              onChange={setTrail}
            />
          </Field>
          <Field label="Route">
            <Segmented
              label="Route"
              value={path}
              options={PATHS}
              onChange={setPath}
            />
          </Field>
          <Slider
            id="ws-time"
            label="Flight time"
            value={duration}
            min={800}
            max={4000}
            step={100}
            format={(n) => `${(n / 1000).toFixed(1)}s`}
            onChange={setDuration}
          />
          <Slider
            id="ws-size"
            label="Star size"
            value={size}
            min={12}
            max={40}
            step={1}
            format={(n) => `${n}px`}
            onChange={setSize}
          />
          <Slider
            id="ws-rest"
            label="Resting visibility"
            value={rest}
            min={0.15}
            max={1}
            step={0.05}
            format={(n) => `${Math.round(n * 100)}%`}
            onChange={setRest}
          />
          <Field label="Star colour" value={color.toUpperCase()}>
            <input
              type="color"
              className="swatch"
              aria-label="Star colour"
              value={color}
              onChange={(e) => setColor(e.target.value)}
            />
          </Field>
        </Group>

        <Group title="Behaviour" open={false}>
          <Slider
            id="ws-gold"
            label="Golden star chance"
            value={golden}
            min={0}
            max={1}
            step={0.05}
            format={(n) => `${Math.round(n * 100)}%`}
            onChange={setGolden}
          />
          <Switch
            checked={avoid}
            onChange={setAvoid}
            note="Lands away from links, buttons, headings and images."
          >
            Avoid content
          </Switch>
          <Switch
            checked={auto}
            onChange={setAuto}
            note="Launches by itself now and then, silently."
          >
            Auto-launch
          </Switch>
          <Switch
            checked={companion}
            onChange={setCompanion}
            note="A PixelPet that reacts when the star flies."
          >
            Pet companion
          </Switch>
        </Group>

        <Group title="Sound" open={false}>
          <Switch
            checked={sound}
            onChange={(on) => {
              setSound(on);
              if (on) playArriveSound(volume);
            }}
            note="Plays on real clicks. Check your device is not muted."
          >
            Whoosh &amp; chime
          </Switch>
          <Slider
            id="ws-vol"
            label="Volume"
            value={volume}
            min={0.1}
            max={1}
            step={0.05}
            format={(n) => `${Math.round(n * 100)}%`}
            onChange={setVolume}
          />
        </Group>

        <button type="button" className="ghost reset" onClick={reset}>
          Reset everything
        </button>
      </aside>
    </div>
  );
}
