import "./style.css";

const app = document.querySelector<HTMLElement>("#app");

async function start() {
  if (!app) throw new Error("Missing #app");
  const response = await fetch("/deck.json");
  if (!response.ok) throw new Error(`Unable to load deck.json: ${response.status}`);
  const deck = await response.json();

  app.innerHTML = `
    <header>
      <p>CAROUSEL / WORKING COPY</p>
      <h1>${deck.platform === "linkedin" ? "LinkedIn Document" : "Instagram Carousel"}</h1>
    </header>
    <section aria-label="Carousel slides">
      ${deck.slides
        .map(
          (slide: { id: string; title: string }) => `
            <article>
              <span>${slide.id}</span>
              <h2>${slide.title}</h2>
            </article>
          `
        )
        .join("")}
    </section>
  `;
}

start().catch((error) => {
  if (app) app.textContent = error instanceof Error ? error.message : String(error);
  throw error;
});
