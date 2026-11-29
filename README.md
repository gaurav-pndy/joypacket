# joypacket

> Little packets of joy for the web.

[![npm](https://img.shields.io/npm/v/joypacket?color=ffcf4a&labelColor=15171d)](https://www.npmjs.com/package/joypacket)
[![CI](https://github.com/gaurav-pndy/joypacket/actions/workflows/ci.yml/badge.svg)](https://github.com/gaurav-pndy/joypacket/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/joypacket?color=7fd8a6&labelColor=15171d)](LICENSE)

**Try it live:**
[Pixel Pet](https://gaurav-pndy.github.io/joypacket/#pixel-pet) ·
[Wish Star](https://gaurav-pndy.github.io/joypacket/#wish-star) ·
[Changelog](CHANGELOG.md)

**Jump to:** [Install](#install) · [Pixel Pet](#pixel-pet) · [Wish Star](#wish-star) ·
[Accessibility](#accessibility)

Small, playful React components that make a website feel a little more alive.
Drop one in and your page gets a pet to say hello to, or a secret star to find.
No images, fonts or sound files to load: the pets are drawn in SVG and the
sounds are synthesized.

![A star shoots across the page and lands a wish, while a pixel cat looks up](https://raw.githubusercontent.com/gaurav-pndy/joypacket/main/docs/wish-star.gif)

## What's inside

- **[Pixel Pet](#pixel-pet)**: a pixel pet that peeks over the edge of your
  page. Five pets (cat, dog, bunny, fox, bear) in 18 hand-drawn variants. It
  sleeps when idle, wakes when clicked and talks back.
- **[Wish Star](#wish-star)**: a tiny star hidden at the edge of the page.
  Click it and it shoots across the screen with a trail and lands a wish: plain
  text, a link or a code to copy. Now and then it is a rare golden one.

The two know about each other: when the star flies, a pet on the same page
looks up and reacts.

## Install

```bash
npm i joypacket
```

Needs React 18+. Nothing else is needed: the styles are injected automatically
the first time a component is imported.

**Next.js / SSR:** the components are marked `"use client"` and are safe to
render on the server, so you can use them straight from a Server Component or
a layout. **Strict CSP?** Import `joypacket/style.css` yourself instead of
relying on the injected `<style>` tag.

## Pixel Pet

A small pixel pet that peeks over the edge of your page. It sleeps when idle,
wakes up when clicked, and says something when clicked while awake.

```tsx
import { PixelDog } from "joypacket/pets";

<PixelDog variant="corgi" position="bottom-right" messages={["Hi!"]} />;
```

Every pet has its own component in `joypacket/pets` (`PixelCat`, `PixelDog`,
`PixelBunny`, `PixelFox`, `PixelBear`). They
are thin wrappers around the generic `<PixelPet pet="cat" />`, which is the
one to use when the pet is chosen at runtime (e.g. a settings screen).

```tsx
<PixelPetProvider ledgeColor="#687386" ledgeSize={5}>
  <PixelPet pet="cat" position="bottom-right" />
</PixelPetProvider>
```

| Prop              | Default              | Notes                                                                                                                                                             |
| ----------------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pet`             | `"cat"`              | Which character to show (see `PIXEL_PET_NAMES`). Not needed on `PixelCat`.                                                                                        |
| `variant`         | pet's first          | A different look with its own drawing (see the table below).                                                                                                      |
| `colors`          | –                    | Tweak the variant's colours (`#rgb`/`#rrggbb`); shades are derived. Slots: `fur`, `belly`, `markings`, `eyes`, `accent` (what each means depends on the variant). |
| `position`        | `"bottom-right"`     | Edge + spot along it, e.g. `top-left`, `left-center`.                                                                                                             |
| `size`            | `100`                | px.                                                                                                                                                               |
| `offset`          | `24`                 | px along the edge.                                                                                                                                                |
| `messages`        | pet's built-in lines | Replace what it says. `[]` = silent.                                                                                                                              |
| `messageDuration` | `3500`               | ms.                                                                                                                                                               |
| `sleepAfter`      | `30000`              | ms of idle time; `null` = never sleeps.                                                                                                                           |
| `onInteract`      | –                    | Called on every click.                                                                                                                                            |

### Pets and variants

| Pet     | Variants                                         |
| ------- | ------------------------------------------------ |
| `cat`   | `tabby` (default), `siamese`, `calico`, `fold`   |
| `dog`   | `shiba` (default), `corgi`, `husky`, `dalmatian` |
| `bunny` | `lop` (default), `dutch`, `lionhead`, `wild`     |
| `fox`   | `red` (default), `arctic`, `fennec`              |
| `bear`  | `panda` (default), `polar`, `brown`, `red-panda` |

`PixelPetProvider` draws one shared ledge per active edge (`ledgeColor`,
`ledgeSize`, default 5px). Without a provider, `PixelPet` draws its own.

## Adding a pet

1. Create `src/components/PixelPet/pets/<name>.tsx` exporting a
   `PixelPetDefinition`: built-in messages, `variants` and `resolvePalette`.
   Each variant has its own `Art` (a separate drawing) plus default colours.
   Follow the canvas rules in `pets/contract.ts`; `pets/cat/` is the template
   (one file per breed; `pets/shared.tsx` and `pets/palette.ts` hold the shared pieces).
2. Register it in `pets/index.ts`.
3. Add a wrapper component (e.g. `PixelOtter`) to `src/pets.tsx`.

A variant is a different drawing (breed, species form, pattern), not a
recolour. Colours are only its defaults; users can tweak them with `colors`.

Mood animations (blink, tail sway, bounce, breathing) come from CSS classes
(`jp-pet-head`, `jp-pet-eyes`, `jp-pet-paws`, `jp-pet-tail`, ...) so a new
pet only tags the parts it has.

## Wish Star

A tiny, quiet star waits at the edge of the page, like an easter egg. It fades
in a moment after load and lights up when hovered. Click it and it charges up,
shoots across the screen leaving a trail of falling stardust, and lands with a
soft flash and a random wish. A few seconds later the star fades back in.

```tsx
import { WishStar } from "joypacket/wish-star";

<WishStar
  position="top-right"
  trail="rainbow"
  sound
  wishes={["Good luck!", "Have a great day"]}
/>;
```

| Prop                            | Default          | Notes                                                                                                                                                                                                                      |
| ------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `position`                      | `"top-right"`    | Corner or edge spot, same names as the pet (`bottom-left`, `left-center`, ...).                                                                                                                                            |
| `size` / `offset`               | `18` / `24`      | Star width and distance from the screen edge, in px.                                                                                                                                                                       |
| `restingOpacity`                | `0.6`            | How visible the star is while it waits (0 to 1). It lights up fully on hover and focus.                                                                                                                                    |
| `appearAfter`                   | `1500`           | Ms before the star fades in after load, so it is found rather than shown. `0` for right away.                                                                                                                              |
| `appearOnScroll`                | –                | Fraction of the page (0 to 1) the visitor must scroll before the star appears. Combine with `appearAfter` (either one arms it); use `appearAfter={null}` for scroll only.                                                  |
| `limit` / `storageKey`          | –                | `{ per: "session" \| "day", max }` caps how many wishes a visitor gets; once reached the star stays away. Counted in `sessionStorage`/`localStorage` under `storageKey` (default `"joypacket-wish"`).                      |
| `avoid`                         | content selector | Landing spots avoid links, buttons, headings, images, etc. Pass your own selector, or `false` to land anywhere. Add `data-wish-avoid` to any element to protect it.                                                        |
| `wishes`                        | built-in list    | Strings, or `{ text, href }` (a link) or `{ text, code }` (click to copy). One is picked at random, never the same twice in a row. `[]` flies without a message. Only http(s), mailto, tel and relative links are allowed. |
| `goldenChance` / `goldenWishes` | `0.1`            | Chance that a launch is a rare golden star with a bigger show, a fuller chime and its own wishes. `0` disables.                                                                                                            |
| `wishDuration`                  | `4500`           | How long the wish stays, in ms.                                                                                                                                                                                            |
| `color`                         | `"#ffd84d"`      | Star colour (`#rgb`/`#rrggbb`).                                                                                                                                                                                            |
| `trail`                         | `"sparkle"`      | `sparkle`, `comet`, `rainbow`, `pixel` or `none`.                                                                                                                                                                          |
| `trailColors`                   | by trail         | Your own trail colours (hex).                                                                                                                                                                                              |
| `path`                          | `"arc"`          | The route: `arc`, `straight` or `wave`.                                                                                                                                                                                    |
| `duration`                      | `1900`           | Flight time in ms.                                                                                                                                                                                                         |
| `sound`                         | `false`          | `true` plays a layered whoosh and chime (synthesized, no file to load); a string is the URL of your own sound, or `{ launch, land }` for one each. Only real clicks make sound, and browsers need a click first.           |
| `volume`                        | `0.6`            | 0 to 1.                                                                                                                                                                                                                    |
| `cooldown`                      | `5000`           | Ms after landing before the star returns.                                                                                                                                                                                  |
| `twinkleEvery`                  | `8000`           | Ms between idle twinkles, `null` for none.                                                                                                                                                                                 |
| `autoLaunchEvery`               | `null`           | Let the star launch by itself: a number of ms or a `[min, max]` range. Auto-launches are silent.                                                                                                                           |
| `zIndex`                        | `9999`           |                                                                                                                                                                                                                            |
| `onWish`                        | –                | Called with the wish text and `{ golden, href }` when it appears.                                                                                                                                                          |

Theme the wish with CSS variables on the star or any parent:
`--jp-wish-bg`, `--jp-wish-ink` and `--jp-wish-accent`.

On touch screens the star gives a single gentle pulse as a hint and has a
44px tap target. The star also announces itself to `PixelPet` (through the
`joypacket:wish-launch` and `joypacket:wish-land` window events), so a pet on
the same page looks up and reacts; turn that off with `reactToWishes={false}`
or set your own lines with `wishReactions`.

With `prefers-reduced-motion` the star does not fly: the wish simply appears
next to it. The wish is announced to screen readers, and the star is a real
keyboard-focusable button.

## Accessibility

- The pet's head is a real `<button>` (keyboard focusable, Enter/Space work,
  visible focus ring) labelled "Say hello to the pixel cat" / "Wake up the
  pixel cat".
- Messages are announced to screen readers through a polite live region; the
  visual bubble itself is hidden from assistive tech so nothing is read twice.
- `prefers-reduced-motion` turns the animations off.
- Wish Star works the same way: a focusable button labelled "Make a wish", and
  the wish goes through a live region.

## Development

```bash
npm run dev        # demo page
npm test           # vitest + Testing Library (every pet and variant is rendered)
npm run typecheck
npm run build
```
