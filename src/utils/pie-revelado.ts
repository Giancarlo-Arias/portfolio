import { onAstroPageLoad } from "./animation";

onAstroPageLoad(() => {
  const root = document.documentElement;
  const pie = document.querySelector<HTMLElement>(".pie");
  if (!pie) return;
  const medir = () => root.style.setProperty("--pie-h", `${pie.offsetHeight}px`);
  medir();
  root.classList.add("pie-fijo");
  const observer = new ResizeObserver(medir);
  observer.observe(pie);
  document.addEventListener("astro:before-swap", () => { observer.disconnect(); root.classList.remove("pie-fijo"); }, { once: true });
});
