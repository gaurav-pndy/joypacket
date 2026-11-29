# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [0.2.1] - 2026-11-29

### Changed

- README: short intro, what is included, the demo GIF at the top, install
  section, and direct links to each component and its live demo.

## [0.2.0] - 2026-11-29

### Added

- `WishStar` component (`joypacket/wish-star`): a tiny star in a corner that
  shoots across the screen when clicked, leaves a trail and shows a random
  wish. Options for position, colour, trail (`sparkle`, `comet`, `rainbow`,
  `pixel`, `none`), route (`arc`, `straight`, `wave`), flight time, optional
  synthesized click sound, cooldown, idle twinkle and auto-launch.
- The star is small and quiet while it waits (`size`, `restingOpacity`),
  fades in after load (`appearAfter`) and lights up on hover or focus.
- The flight has a charge-up, a natural speed curve, a soft glow, flickering
  stardust that falls, and a landing with a ring and a flare. Respects
  `prefers-reduced-motion` and is announced to screen readers.
- Rare golden star (`goldenChance`, `goldenWishes`) with a bigger flight.
- Smarter timing: `appearOnScroll` and a visit `limit` (session or day).
- Landing spots avoid important content (`avoid`, `data-wish-avoid`).
- Wishes can be links (`{ text, href }`) or copy-to-clipboard codes
  (`{ text, code }`).
- Louder, layered sound (whoosh and chime, with a soft limiter); `sound` can
  be `{ launch, land }`; default `volume` is now `0.6`.
- Link wishes are underlined with a ↗/→ arrow and copy-code wishes show a copy icon, so it is clear they can be clicked.
- Touch: bigger tap target and a one-time pulse hint.
- `PixelPet` reacts to wishes (`reactToWishes`, `wishReactions`).
- Window events `joypacket:wish-launch` and `joypacket:wish-land`.

## [0.1.0] - 2026-11-27

First public release: **Pixel Pet**.

### Added

- `PixelPet` component: a pixel pet that peeks over the edge of the page,
  sleeps when idle, wakes when clicked, and shows a happy face and a short
  message when clicked while awake. Only the head is clickable.
- Five pets with 18 hand-drawn variants: cat (tabby, siamese, calico, fold),
  dog (shiba, corgi, husky, dalmatian), bunny (lop, dutch, lionhead, wild),
  fox (red, arctic, fennec) and bear (panda, polar, brown, red-panda).
- Named components via `joypacket/pets` (`PixelCat`, `PixelDog`, `PixelBunny`,
  `PixelFox`, `PixelBear`) plus the generic `<PixelPet pet="..." variant="..." />`.
- Placement on any edge (`position`), `size`, `offset`, custom `messages`,
  `messageDuration`, `sleepAfter`, `colors` overrides (hex only) and
  `onInteract`.
- `PixelPetProvider` for a shared, minimal ledge (`ledgeColor`, `ledgeSize`).
- Playful speech bubble that always stays inside the viewport.
- Accessibility: real `<button>`, keyboard support, focus ring, screen-reader
  live region, `prefers-reduced-motion` support.
- Server-side rendering support and `"use client"` for Next.js App Router.
- Styles are injected automatically; `joypacket/style.css` is available for
  strict-CSP setups.
