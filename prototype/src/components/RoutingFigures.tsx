const AGENTS = ["CODEX", "CLAUDE", "ANTIGRAVITY"];

export function SwitchboardFigure() {
  return (
    <svg
      className="routing-figure routing-figure--switchboard"
      viewBox="0 0 460 480"
      role="img"
      aria-label="多模型路由切換盤"
    >
      <circle className="figure-rule" cx="230" cy="240" r="180" />
      <circle className="figure-rule figure-rule--dashed" cx="230" cy="240" r="134" />
      <circle className="figure-fill" cx="230" cy="240" r="50" />
      <path className="figure-route" d="M20 240H180M280 240H338V96H432" />
      <path className="figure-route" d="M280 240H432" />
      <path className="figure-route figure-route--secondary" d="M280 240H338V384H432" />
      <path className="figure-tick" d="M230 40V72M230 408V440M30 240H68M392 240H430" />
      {[96, 240, 384].map((y, index) => (
        <g key={AGENTS[index]}>
          <circle className="figure-node" cx="338" cy={y} r="8" />
          <circle className="figure-terminal" cx="432" cy={y} r="13" />
          <text className="figure-label" x="420" y={y - 24} textAnchor="end">
            {AGENTS[index]}
          </text>
        </g>
      ))}
      <text className="figure-index" x="230" y="227" textAnchor="middle">
        ROUTE
      </text>
      <text className="figure-index" x="230" y="258" textAnchor="middle">
        MATRIX
      </text>
      <text className="figure-label" x="20" y="220">
        TASK / IN
      </text>
    </svg>
  );
}

export function ProcessFigure() {
  const steps = [
    "TASK_IN",
    "RISK_EVAL",
    "DISPATCH",
    "VERIFY",
    "ESCALATE"
  ];

  return (
    <svg
      className="routing-figure routing-figure--process"
      viewBox="0 0 760 660"
      role="img"
      aria-label="AGENTS.md 路由流程"
    >
      <path className="figure-rule" d="M90 78V582" />
      <path className="figure-route" d="M90 78V582" />
      <path
        className="figure-route figure-route--secondary figure-rule--dashed"
        d="M90 456H670V204H610"
      />
      {steps.map((step, index) => {
        const y = 78 + index * 126;
        return (
          <g key={step}>
            <circle className="figure-terminal" cx="90" cy={y} r="13" />
            <line className="figure-rule" x1="114" y1={y} x2="620" y2={y} />
            <text className="figure-index" x="144" y={y - 13}>
              {String(index + 1).padStart(2, "0")}
            </text>
            <text className="figure-label figure-label--large" x="206" y={y + 9}>
              {step}
            </text>
          </g>
        );
      })}
      <text className="figure-label" x="670" y="438" textAnchor="end">
        FALLBACK LOOP
      </text>
    </svg>
  );
}

export function AllocationFigure() {
  return (
    <svg
      className="routing-figure routing-figure--allocation"
      viewBox="0 0 760 460"
      role="img"
      aria-label="推理資源分配圖"
    >
      <path className="figure-rule" d="M48 100H712M48 310H712" />
      <path className="figure-route" d="M48 100H510" />
      <path className="figure-route figure-route--secondary" d="M48 310H690" />
      <circle className="figure-terminal" cx="510" cy="100" r="14" />
      <circle className="figure-node" cx="690" cy="310" r="9" />
      <text className="figure-index" x="48" y="58">
        HIGH REASONING
      </text>
      <text className="figure-label figure-label--large" x="48" y="160">
        ARCHITECTURE / INTEGRATION / ACCEPTANCE
      </text>
      <text className="figure-index" x="48" y="268">
        HIGH EFFICIENCY
      </text>
      <text className="figure-label figure-label--large" x="48" y="370">
        CLEAR / BOUNDED / VERIFIABLE EXECUTION
      </text>
    </svg>
  );
}
