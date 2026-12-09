import { onAstroPageLoad } from "./animation";

/** El pie queda fijo detrás del contenido; al terminar la página, el contenido sube y lo deja a la vista. */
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
