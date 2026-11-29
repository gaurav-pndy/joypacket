import { useState } from "react";
import { PixelPet } from "../src/components/PixelPet/PixelPet";
import {
  PETS,
  PIXEL_PET_NAMES,
  getPixelPetVariants,
} from "../src/components/PixelPet/pets";
import type {
  PixelPetName,
  PixelPetVariant,
} from "../src/components/PixelPet/pets";
import type { PixelPetPosition } from "../src/components/PixelPet/types";
import {
  CodeBlock,
  Field,
  Group,
  PositionPicker,
  Segmented,
  Slider,
  edgeOf,
  jsx,
  sideFor,
} from "./ui";

const DEFAULT_MESSAGES = [
  "Hello there! 👋",
  "Need a little break?",
  "Nice website!",
  "Psst... you're awesome!",
];
const LEDGE_COLOR = "#687386";

export default function PetDemo() {
  const [pet, setPet] = useState<PixelPetName>("cat");
  const [variant, setVariant] = useState<string>(PETS.cat.defaultVariant);
  const [fur, setFur] = useState<string | null>(null);
  const [position, setPosition] = useState<PixelPetPosition>("bottom-right");
  const [size, setSize] = useState(100);
  const [ledgeSize, setLedgeSize] = useState(5);
  const [ledgeColor, setLedgeColor] = useState(LEDGE_COLOR);
  const [messages, setMessages] = useState(DEFAULT_MESSAGES);
  const [draft, setDraft] = useState("");
  const [hits, setHits] = useState(0);

  const side = sideFor(position);
  const edge = edgeOf(position);

  const code =
    `import { PixelPet } from "joypacket/pixel-pet";\n\n` +
    jsx("PixelPet", [
      ["pet", pet, "cat"],
      ["variant", variant, PETS[pet].defaultVariant],
      ["colors", fur ? { fur } : undefined],
      ["position", position, "bottom-right"],
      ["size", size, 100],
      ["ledgeSize", ledgeSize, 5],
      ["ledgeColor", ledgeColor, LEDGE_COLOR],
      [
        "messages",
        JSON.stringify(messages) === JSON.stringify(DEFAULT_MESSAGES)
          ? undefined
          : messages,
      ],
    ]);

  const reset = () => {
    setPet("cat");
    setVariant(PETS.cat.defaultVariant);
    setFur(null);
    setPosition("bottom-right");
    setSize(100);
    setLedgeSize(5);
    setLedgeColor(LEDGE_COLOR);
    setMessages(DEFAULT_MESSAGES);
  };

  return (
    <div className="workspace" data-side={side}>
      <section className="stage stage--dusk" aria-label="Pixel Pet preview">
        <div className="stage__body">
          {/* <p className="kicker"><span className="dot" /> Live — this is the real component</p> */}
          <h1>
            Say hello.
            <br />
            It lives on the <em>{edge}</em> edge of&nbsp;your&nbsp;window.
          </h1>
          <p className="lede">
            Hover its head and it looks back. Click it and it talks. Leave it
            alone for a while and it falls asleep. Everything on the {side} is
            wired to it, so change anything and watch.
          </p>
          <div className="stats">
            <span>
              pets <b>{PIXEL_PET_NAMES.length}</b>
            </span>
            <span>
              looks{" "}
              <b>
                {PIXEL_PET_NAMES.reduce(
                  (n, p) => n + getPixelPetVariants(p).length,
                  0,
                )}
              </b>
            </span>
            <span>
              clicks <b>{hits}</b>
            </span>
          </div>
          <CodeBlock title="your code" code={code} />
        </div>
      </section>

      <PixelPet
        pet={pet}
        variant={variant as PixelPetVariant}
        colors={fur ? { fur } : undefined}
        position={position}
        size={size}
        ledgeSize={ledgeSize}
        ledgeColor={ledgeColor}
        messages={messages}
        onInteract={() => setHits((n) => n + 1)}
      />

      <aside className="panel" aria-label="Pixel Pet controls">
        <Group title="Who">
          <Segmented
            label="Pet"
            value={pet}
            options={PIXEL_PET_NAMES}
            onChange={(name) => {
              setPet(name);
              setVariant(PETS[name].defaultVariant);
              setFur(null);
            }}
          />
          <Field label="Coat">
            <Segmented
              label="Variant"
              value={variant}
              options={getPixelPetVariants(pet) as readonly string[]}
              onChange={(v) => {
                setVariant(v);
                setFur(null);
              }}
            />
          </Field>
          <Field
            label="Fur colour"
            value={fur ? fur.toUpperCase() : "from coat"}
          >
            <div className="row">
              <input
                type="color"
                className="swatch"
                aria-label="Fur colour"
                value={fur ?? "#4b5775"}
                onChange={(e) => setFur(e.target.value)}
              />
              <button
                type="button"
                className="ghost"
                onClick={() => setFur(null)}
              >
                Reset
              </button>
            </div>
          </Field>
        </Group>

        <Group title="Where & how big">
          <PositionPicker value={position} onChange={setPosition} />
          <Slider
            id="pet-size"
            label="Size"
            value={size}
            min={64}
            max={160}
            step={4}
            format={(n) => `${n}px`}
            onChange={setSize}
          />
          <Slider
            id="pet-ledge"
            label="Ledge thickness"
            value={ledgeSize}
            min={2}
            max={16}
            step={1}
            format={(n) => `${n}px`}
            onChange={setLedgeSize}
          />
          <Field label="Ledge colour" value={ledgeColor.toUpperCase()}>
            <input
              type="color"
              className="swatch"
              aria-label="Ledge colour"
              value={ledgeColor}
              onChange={(e) => setLedgeColor(e.target.value)}
            />
          </Field>
        </Group>

        <Group title="What it says">
          <ul className="wishlist">
            {messages.map((m, i) => (
              <li key={`${m}-${i}`}>
                <span>{m}</span>
                <button
                  type="button"
                  aria-label={`Remove “${m}”`}
                  onClick={() =>
                    setMessages((c) => c.filter((_, j) => j !== i))
                  }
                >
                  ×
                </button>
              </li>
            ))}
            {messages.length === 0 && (
              <li className="empty">No messages. The pet stays quiet.</li>
            )}
          </ul>
          <form
            className="adder"
            onSubmit={(e) => {
              e.preventDefault();
              const t = draft.trim();
              if (t) {
                setMessages((c) => [...c, t]);
                setDraft("");
              }
            }}
          >
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Something for it to say…"
              aria-label="New message"
              maxLength={80}
            />
            <button type="submit" className="solid">
              Add
            </button>
          </form>
        </Group>

        <button type="button" className="ghost reset" onClick={reset}>
          Reset everything
        </button>
      </aside>
    </div>
  );
}
