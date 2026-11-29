import { darken, lighten } from "../PixelPet/pets/color";

/** A chunky 11x12 pixel star. O = outline, Y = fill, H = highlight. */
export const STAR_ROWS = [
  ".....O.....",
  "....OYO....",
  "....OYO....",
  "...OYYYO...",
  "OOOOYHYOOOO",
  "OYHHYYYYYYO",
  ".OYYYYYYYO.",
  "..OYYYYYO..",
  "..OYYYYYO..",
  ".OYYYOYYYO.",
  ".OYYO.OYYO.",
  ".OOO...OOO.",
];
export const STAR_W = 11;
export const STAR_H = STAR_ROWS.length;

export function starColors(color: string): Record<string, string> {
  return { O: darken(color, 0.55), Y: color, H: lighten(color, 0.65) };
}
