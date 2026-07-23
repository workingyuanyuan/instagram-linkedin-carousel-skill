import type { VisualSampleSlide } from "../lib/design-system";
import {
  AllocationFigure,
  ProcessFigure,
  SwitchboardFigure
} from "./RoutingFigures";

function HighlightedTitle({
  title,
  highlight
}: Pick<VisualSampleSlide, "title" | "highlight">) {
  const [before, after] = title.split(highlight);

  if (after === undefined) {
    return <>{title}</>;
  }

  return (
    <>
      {before}
      <mark>{highlight}</mark>
      {after}
    </>
  );
}

function SlideChrome({ slide }: { slide: VisualSampleSlide }) {
  return (
    <>
      <header className="slide-chrome slide-chrome--top">
        <span>{slide.eyebrow}</span>
        <span>{slide.id} / 05</span>
      </header>
      <footer className="slide-chrome slide-chrome--bottom">
        <span>AGENT ROUTING / VISUAL STUDY</span>
      </footer>
      <div className="route-spine" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
    </>
  );
}

export function SlideSpecimen({ slide }: { slide: VisualSampleSlide }) {
  return (
    <article
      className={`slide slide--${slide.type}`}
      data-type={slide.type}
      aria-labelledby={`slide-title-${slide.id}`}
    >
      <SlideChrome slide={slide} />
      <div className="slide-grain" aria-hidden="true" />

      <section className="slide-content">
        {slide.type === "cover" && (
          <>
            <div className="cover-copy" data-zone="copy">
              <p className="section-label">FIELD MANUAL / NO. 01</p>
              <h2
                id={`slide-title-${slide.id}`}
                className="cover-title"
                aria-label={slide.title}
              >
                <span>
                  別讓<mark>最強模型</mark>
                </span>
                <span>做所有事</span>
              </h2>
              <p className="slide-deck">{slide.body}</p>
            </div>
            <div className="cover-visual" data-zone="visual">
              <SwitchboardFigure />
            </div>
          </>
        )}

        {slide.type === "editorial" && (
          <>
            <div className="editorial-copy" data-zone="copy">
              <p className="section-label">MODEL EVALUATION / LEDGER</p>
              <h2 id={`slide-title-${slide.id}`}>
                <HighlightedTitle title={slide.title} highlight={slide.highlight} />
              </h2>
            </div>
            <div className="editorial-visual" data-zone="visual">
              <ol className="metric-ledger">
                {slide.items?.map((item, index) => {
                  const [english, chinese] = item.split("｜");
                  return (
                    <li key={item}>
                      <span className="metric-number">0{index + 1}</span>
                      <span className="metric-name">{english}</span>
                      <span className="metric-description">{chinese}</span>
                      <span className="metric-scale" aria-hidden="true">
                        <i /><i /><i /><i /><i />
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </>
        )}

        {slide.type === "process" && (
          <>
            <div className="process-heading" data-zone="copy">
              <p className="section-label">OPERATION / AGENTS.MD</p>
              <h2 id={`slide-title-${slide.id}`}>
                <HighlightedTitle title={slide.title} highlight={slide.highlight} />
              </h2>
            </div>
            <div className="process-visual" data-zone="visual">
              <ProcessFigure />
            </div>
            <ol className="sr-only">
              {slide.items?.map((item) => <li key={item}>{item}</li>)}
            </ol>
          </>
        )}

        {slide.type === "list" && (
          <>
            <div className="list-heading" data-zone="copy">
              <p className="section-label">BOUNDARY / RETAINED SCOPE</p>
              <h2 id={`slide-title-${slide.id}`}>
                <HighlightedTitle title={slide.title} highlight={slide.highlight} />
              </h2>
              <p className="margin-note">
                委派的前提，是分工收益高於協作成本。
              </p>
            </div>
            <div className="list-visual" data-zone="visual">
              <ol className="scope-list">
                {slide.items?.map((item, index) => (
                  <li key={item}>
                    <span>0{index + 1}</span>
                    <strong>{item}</strong>
                  </li>
                ))}
              </ol>
            </div>
          </>
        )}

        {slide.type === "conclusion" && (
          <>
            <div className="conclusion-copy" data-zone="copy">
              <p className="section-label">RESOURCE ALLOCATION / FINAL NOTE</p>
              <h2 id={`slide-title-${slide.id}`}>
                <HighlightedTitle title={slide.title} highlight={slide.highlight} />
              </h2>
            </div>
            <div className="conclusion-visual" data-zone="visual">
              <AllocationFigure />
              <p className="conclusion-note">{slide.body}</p>
            </div>
          </>
        )}
      </section>
    </article>
  );
}
