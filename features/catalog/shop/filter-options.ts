/** Shared static filter option sets used by the shop filter UI. */

export const SIZE_OPTIONS = ["S", "M", "L", "XL", "XXL"] as const;

export const COLOR_OPTIONS = [
  "Natural",
  "Terracotta",
  "Sage",
  "Ochre",
  "Clay",
  "Olive",
  "Blush",
  "Mustard",
  "Beige",
  "Sand",
  "Umber",
] as const;

/** Approximate hex swatches for the colour checkboxes (visual hint only). */
export const COLOR_SWATCHES: Record<string, string> = {
  Natural: "#efe7d8",
  Terracotta: "#c76b4a",
  Sage: "#9caf88",
  Ochre: "#cc9544",
  Clay: "#9c5b3b",
  Olive: "#767b4b",
  Blush: "#e3b6ad",
  Mustard: "#d4a017",
  Beige: "#e5d3b3",
  Sand: "#d8c3a5",
  Umber: "#6b4423",
};

export const PRICE_MIN = 0;
export const PRICE_MAX = 5000;
export const PRICE_STEP = 100;

export const RATING_OPTIONS = [4, 3, 2, 1] as const;
