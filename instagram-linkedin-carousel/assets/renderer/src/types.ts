export type Platform = "instagram" | "linkedin";
export type Surface = "dark" | "paper";
export type Grain = "subtle" | "standard" | "heavy";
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
  surface: Surface;
  grain: Grain;
  slides: Slide[];
}

export const GRAIN_OPACITY: Record<Grain, number> = {
  subtle: 0.08,
  standard: 0.1,
  heavy: 0.12
};
