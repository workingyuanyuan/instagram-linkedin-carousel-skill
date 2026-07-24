import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./prototype-shell.css";
import "../../instagram-linkedin-carousel/assets/renderer/src/visual-foundation.css";
import "../../instagram-linkedin-carousel/assets/renderer/src/visual-layouts.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
