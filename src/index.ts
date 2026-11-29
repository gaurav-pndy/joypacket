export { PixelPet } from "./components/PixelPet/PixelPet";
export { PixelPetProvider } from "./components/PixelPet/PixelPetEdge";
export { PIXEL_PET_NAMES, getPixelPetVariants } from "./components/PixelPet/pets";
export { PixelCat, PixelDog, PixelBunny, PixelFox, PixelBear } from "./pets";

export type {
  PixelPetProps,
  PixelPetPosition,
  PixelPetMood,
  PixelPetDefinition,
  PixelPetArtProps,
  PixelPetPalette,
} from "./components/PixelPet/types";
export type { PixelPetName, PixelPetVariant, PixelPetSlot } from "./components/PixelPet/pets";

export {
  WishStar,
  WISH_STAR_DEFAULT_WISHES,
  WISH_STAR_DEFAULT_GOLDEN_WISHES,
  WISH_STAR_EVENTS,
} from "./wish-star";
export type {
  WishStarProps,
  WishStarPosition,
  WishStarTrail,
  WishStarPath,
  WishStarWish,
  WishStarLimit,
  WishStarEventDetail,
} from "./wish-star";
