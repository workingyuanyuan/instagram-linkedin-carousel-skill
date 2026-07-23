export type SurfaceMode = "dark" | "paper";
export type GrainLevel = "subtle" | "standard" | "heavy";
export type SlideType =
  | "cover"
  | "editorial"
  | "process"
  | "list"
  | "conclusion";

export type VisualSampleSlide = {
  id: string;
  type: SlideType;
  eyebrow: string;
  title: string;
  highlight: string;
  body?: string;
  items?: string[];
};

export const GRAIN_OPACITY: Record<GrainLevel, number> = {
  subtle: 0.08,
  standard: 0.1,
  heavy: 0.12
};

const SURFACES = {
  dark: {
    frame: "#171814",
    field: "#10110f",
    text: "#eee4d5",
    muted: "#bba893",
    rule: "rgb(238 228 213 / 32%)"
  },
  paper: {
    frame: "#171814",
    field: "#e8dfcf",
    text: "#29241e",
    muted: "#6f6559",
    rule: "rgb(124 65 32 / 28%)"
  }
} satisfies Record<SurfaceMode, Record<string, string>>;

export function getSurfaceTokens(mode: SurfaceMode) {
  return SURFACES[mode];
}

export const VISUAL_SAMPLE_SLIDES: VisualSampleSlide[] = [
  {
    id: "01",
    type: "cover",
    eyebrow: "MULTI-AGENT DISPATCH / FIELD NOTE 01",
    title: "別讓最強模型做所有事",
    highlight: "最強模型",
    body: "如何讓 Codex、Claude Code 與 Antigravity 各自負責最適合的工作"
  },
  {
    id: "02",
    type: "editorial",
    eyebrow: "EVALUATION LEDGER / THREE AXES",
    title: "不要只問：哪個模型最聰明？",
    highlight: "同時比較",
    items: ["Intelligence｜能否獨立解題", "Capability｜是否適合這類任務", "Cost Efficiency｜是否值得投入額度"]
  },
  {
    id: "03",
    type: "process",
    eyebrow: "AGENTS.MD / ROUTING PROTOCOL",
    title: "把分工寫成系統",
    highlight: "路由層",
    items: ["任務進入", "判斷能力與風險", "選擇合格模型", "執行與驗證", "必要時升級模型"]
  },
  {
    id: "04",
    type: "list",
    eyebrow: "ORCHESTRATOR / RETAINED SCOPE",
    title: "有些工作不值得下放",
    highlight: "分工收益",
    items: ["架構與共用契約", "跨模組整合", "高風險判斷", "模糊需求的拆解", "最終品質驗收"]
  },
  {
    id: "05",
    type: "conclusion",
    eyebrow: "ALLOCATION PRINCIPLE / FINAL NOTE",
    title: "把昂貴推理留在真正需要判斷的地方",
    highlight: "昂貴推理",
    body: "架構、整合與驗收由主 Agent 掌握；規格清楚、可以驗證的執行工作，交給成本效率更高的模型。"
  }
];
