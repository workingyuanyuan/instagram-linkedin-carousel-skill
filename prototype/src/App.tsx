import { type CSSProperties, useState } from "react";
import {
  GRAIN_OPACITY,
  VISUAL_SAMPLE_SLIDES,
  type GrainLevel,
  type SurfaceMode
} from "./lib/design-system";

const SURFACE_OPTIONS: SurfaceMode[] = ["dark", "paper"];
const GRAIN_OPTIONS: GrainLevel[] = ["subtle", "standard", "heavy"];

const LABELS = {
  dark: "Dark",
  paper: "Paper",
  subtle: "Subtle",
  standard: "Standard",
  heavy: "Heavy"
} as const;

export function App() {
  const [surface, setSurface] = useState<SurfaceMode>("dark");
  const [grain, setGrain] = useState<GrainLevel>("standard");
  const previewStyle = {
    "--grain-opacity": GRAIN_OPACITY[grain]
  } as CSSProperties;

  return (
    <main className="prototype-shell">
      <header className="prototype-header">
        <div>
          <p className="prototype-kicker">VISUAL STUDY / 01</p>
          <h1>Instagram Carousel Specimen</h1>
        </div>
        <p className="prototype-note">
          文案僅供本次視覺驗證，不定義 Skill 的通用轉化風格。
        </p>
      </header>

      <section className="toolbar" aria-label="視覺預覽控制">
        <fieldset>
          <legend>Surface</legend>
          {SURFACE_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={surface === option}
              onClick={() => setSurface(option)}
            >
              {LABELS[option]}
            </button>
          ))}
        </fieldset>
        <fieldset>
          <legend>Grain</legend>
          {GRAIN_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={grain === option}
              onClick={() => setGrain(option)}
            >
              {LABELS[option]}
            </button>
          ))}
        </fieldset>
      </section>

      <section
        className="carousel-preview"
        data-testid="carousel-preview"
        data-surface={surface}
        style={previewStyle}
        aria-label="五頁 Instagram carousel 視覺樣本"
      >
        {VISUAL_SAMPLE_SLIDES.map((slide) => (
          <article
            className={`slide slide--${slide.type}`}
            data-type={slide.type}
            key={slide.id}
          >
            <p>{slide.eyebrow}</p>
            <h2>{slide.title}</h2>
            {slide.body && <p>{slide.body}</p>}
            {slide.items && (
              <ul>
                {slide.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </section>
    </main>
  );
}
