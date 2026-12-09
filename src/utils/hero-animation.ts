import { onAstroPageLoad, prefersReducedMotion, queueScrollRefresh } from "./animation";
import { createHeroCasco } from "./hero-casco";
import { createHeroScroll } from "./hero-scroll";
import { createFondoLineas } from "./fondo-lineas";

const initHero = () => {
  document.querySelectorAll<HTMLElement>("[data-hero-root]").forEach((root) => {
    if (root.dataset.heroReady) return;
    root.dataset.heroReady = "true";
    const hero = root.querySelector<HTMLElement>("[data-hero]");
    const media = root.querySelector<HTMLElement>("[data-hero-media]");
    const image = root.querySelector<HTMLImageElement>("[data-hero-image]");
    const lens = root.querySelector<HTMLCanvasElement>("[data-hero-canvas]");
    if (!hero || !media || !image || !lens) return;

    const scroll = !prefersReducedMotion() ? createHeroScroll(root) : null;
    const darkLines = root.querySelector<HTMLCanvasElement>("[data-dark-lineas]");
    const disposeDarkLines = darkLines ? createFondoLineas(darkLines, "rgba(190, 211, 245, .12)") : null;
    const lines = root.querySelector<HTMLCanvasElement>("[data-hero-lineas]");
    const disposeLines = lines ? createFondoLineas(lines) : null;
    let disposed = false;
    let disposeCasco: (() => void) | null = null;
    const abort = new AbortController();
    const cleanup = () => {
      if (disposed) return;
      disposed = true;
      abort.abort();
      disposeCasco?.();
      disposeLines?.();
      disposeDarkLines?.();
      scroll?.();
      delete root.dataset.heroReady;
    };
    document.addEventListener("astro:before-swap", cleanup, { once: true, signal: abort.signal });
    if (!prefersReducedMotion()) disposeCasco = createHeroCasco(root, hero, media, lens);
    queueScrollRefresh();
  });
};

onAstroPageLoad(initHero);
