import { gsap, onAstroPageLoad, prefersReducedMotion, queueScrollRefresh, signalPageIntroReady } from "./animation";
import { createHeroCasco } from "./hero-casco";
import { createHeroScroll } from "./hero-scroll";
import { createFondoLineas } from "./fondo-lineas";
import { playIntroPixels } from "./intro-pixeles";

const initHero = () => {
  document.querySelectorAll<HTMLElement>("[data-hero-root]").forEach((root) => {
    if (root.dataset.heroReady) return;
    root.dataset.heroReady = "true";
    const hero = root.querySelector<HTMLElement>("[data-hero]");
    const media = root.querySelector<HTMLElement>("[data-hero-media]");
    const image = root.querySelector<HTMLImageElement>("[data-hero-image]");
    const lens = root.querySelector<HTMLCanvasElement>("[data-hero-canvas]");
    const overlay = root.querySelector<HTMLElement>("[data-hero-loader]");
    if (!hero || !media || !image || !lens) {
      delete document.documentElement.dataset.intro;
      signalPageIntroReady();
      return;
    }

    const scroll = !prefersReducedMotion() ? createHeroScroll(root) : null;
    const darkLines = root.querySelector<HTMLCanvasElement>("[data-dark-lineas]");
    const disposeDarkLines = darkLines ? createFondoLineas(darkLines, "rgba(190, 226, 209, .12)") : null;
    const lines = root.querySelector<HTMLCanvasElement>("[data-hero-lineas]");
    const disposeLines = lines ? createFondoLineas(lines) : null;
    let disposed = false;
    let finished = false;
    let timeout = 0;
    let disposeIntro: (() => void) | null = null;
    let disposeCasco: (() => void) | null = null;
    const originalOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const introWindow = window as Window & { __portfolioIntroTimer?: number; __portfolioIntroEarly?: AbortController };
    const inertElements = new Map<HTMLElement, boolean>();
    const abort = new AbortController();
    const context = gsap.context(() => {}, root);
    const ready = () => { signalPageIntroReady(); queueScrollRefresh(); };
    const restore = () => {
      delete document.documentElement.dataset.intro;
      clearTimeout(introWindow.__portfolioIntroTimer);
      delete introWindow.__portfolioIntroTimer;
      introWindow.__portfolioIntroEarly?.abort();
      delete introWindow.__portfolioIntroEarly;
      disposeIntro?.();
      disposeIntro = null;
      document.body.style.overflow = originalOverflow;
      delete document.body.dataset.introOverflow;
      inertElements.forEach((value, element) => { element.inert = value; delete element.dataset.introInert; });
      inertElements.clear();
      const returnFocus = overlay?.contains(document.activeElement) ?? false;
      overlay?.remove();
      if (returnFocus && previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
    const cleanup = () => {
      if (disposed) return;
      disposed = true;
      abort.abort();
      disposeCasco?.();
      disposeLines?.();
      disposeDarkLines?.();
      scroll?.();
      clearTimeout(timeout);
      context.revert();
      restore();
      delete root.dataset.heroReady;
    };
    document.addEventListener("astro:before-swap", cleanup, { once: true, signal: abort.signal });
    if (!prefersReducedMotion()) disposeCasco = createHeroCasco(root, hero, media, lens);

    if (!overlay || document.documentElement.dataset.intro !== "play" || prefersReducedMotion()) {
      restore();
      ready();
      return;
    }
    // A partir de aquí manda el límite propio de la intro; el temporizador de seguridad ya no hace falta.
    clearTimeout(introWindow.__portfolioIntroTimer);
    document.body.append(overlay);
    document.body.dataset.introOverflow = originalOverflow;
    document.body.style.overflow = "hidden";
    Array.from(document.body.children).forEach((element) => {
      if (element instanceof HTMLElement && element !== overlay) {
        inertElements.set(element, element.inert);
        element.dataset.introInert = String(element.inert);
        element.inert = true;
      }
    });
    introWindow.__portfolioIntroEarly?.abort();
    delete introWindow.__portfolioIntroEarly;
    overlay.focus({ preventScroll: true });
    // Revertir el contexto cancela la animación; restaurar retira la capa de la intro.
    const finish = () => {
      if (finished || disposed) return;
      finished = true;
      clearTimeout(timeout);
      context.revert();
      restore();
      ready();
    };
    // Sin botón visible: un toque o Escape omiten la intro.
    overlay.addEventListener("click", finish, { signal: abort.signal });
    document.addEventListener("keydown", (event) => { if (event.key === "Escape") finish(); }, { signal: abort.signal });
    timeout = window.setTimeout(finish, 7500);
    try {
      context.add(() => { disposeIntro = playIntroPixels(overlay, image, finish); });
    } catch { disposeIntro = null; }
    if (!disposeIntro) finish();
  });
};

onAstroPageLoad(initHero);
