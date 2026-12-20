export type Platform = "instagram" | "linkedin";
export type Theme = "dark" | "light";
export type SlideType =
  | "cover"
  | "editorial"
  | "list"
  | "process"
  | "conclusion";
export type VisualKind = "switchboard" | "process" | "rails";

export interface SlideVisual {
  kind: VisualKind;
  labels: string[];
}

export interface Slide {
  id: string;
  type: SlideType;
  eyebrow: string;
  title: string;
  highlight?: string;
  body?: string;
  items?: string[];
  visual?: SlideVisual;
}

export interface Deck {
  platform: Platform;
  sourceText: string;
  caption: string;
  /** Defaults to dark; "paper" is the legacy name of "light". */
  surface?: Theme | "paper";
  slides: Slide[];
}

export function deckTheme(deck: Deck): Theme {
  return deck.surface === "light" || deck.surface === "paper" ? "light" : "dark";
}
