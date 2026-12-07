import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Zebra-crossing stripes inside every main button (design system v3).
const stripe = (root: ParentNode) => root.querySelectorAll?.(".btn:not(.ghost)").forEach((b) => {
  if (b.querySelector(":scope > .bars")) return;
  const bars = document.createElement("span"); bars.className = "bars"; bars.setAttribute("aria-hidden", "true");
  for (let j = 0; j < 8; j++) { const i = document.createElement("i"); i.style.setProperty("--j", String(j)); i.style.setProperty("--o", j % 2 ? "bottom" : "top"); bars.appendChild(i); }
  b.prepend(bars);
});
new MutationObserver(() => stripe(document)).observe(document.body, { childList: true, subtree: true });
stripe(document);
