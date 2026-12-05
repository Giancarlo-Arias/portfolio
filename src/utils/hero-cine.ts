import { ScrollTrigger, queueScrollRefresh } from "./animation";

/** Medidas del primer fotograma de cada secuencia; deben coincidir con las del render. */
const FORMATS = {
  movil: { width: 1080, height: 1920, portrait: .46, center: .5, anchorY: 1 },
} as const;
type Format = keyof typeof FORMATS;
const mobileFrames = import.meta.glob<string>("../assets/hero-cine/movil/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});

/** Prepara el recorrido y devuelve su comprobación inicial y su limpieza. */
export function createHeroCine(root: HTMLElement, hero: HTMLElement, media: HTMLElement) {
  const stage = root.querySelector<HTMLElement>("[data-cine-stage]");
  const canvas = root.querySelector<HTMLCanvasElement>("[data-cine-canvas]");
  const copy = root.querySelector<HTMLElement>("[data-hero-copy]");
  const ui = root.querySelector<HTMLElement>("[data-cine-ui]");
  const hint = root.querySelector<HTMLElement>("[data-cine-hint]");
  const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-cine-card]"));
  const mobileQuery = matchMedia("(max-width: 767px) and (max-aspect-ratio: 5/8) and (min-height: 600px) and (prefers-reduced-motion: no-preference)");
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  // El recorrido solo existe en teléfonos: en escritorio el retrato va centrado y fijo.
  const pickFormat = (): Format | null => mobileQuery.matches && !connection?.saveData ? "movil" : null;
  let format: Format | null = null;
  let activeWidth = 0;
  const abort = new AbortController();
  const images = new Map<number, HTMLImageElement>();
  const pending = new Map<HTMLImageElement, () => void>();
  const originalInert = copy?.inert ?? false;
  let trigger: ScrollTrigger | null = null;
  let observer: IntersectionObserver | null = null;
  let sizeObserver: ResizeObserver | null = null;
  let active = false, disposed = false, visible = true, started = false, token = 0;
  let frame = 0, progress = 0, current = 0, drawn = -1, width = 0, height = 0;
  let initialResolve: (() => void) | null = null;
  const initial = new Promise<void>((resolve) => { initialResolve = resolve; });
  const settleInitial = () => { initialResolve?.(); initialResolve = null; };
  const context = canvas?.getContext("2d");
  const clamp = (value: number) => Math.max(0, Math.min(1, value));
  const fade = (value: number, from: number, to: number) => clamp((value - from) / (to - from));
  const load = (index: number, run: number): Promise<boolean> => new Promise((resolve) => {
    const image = new Image();
    let timer = 0;
    const done = (ok: boolean) => {
      clearTimeout(timer);
      pending.delete(image);
      image.onload = null; image.onerror = null;
      if (ok && !disposed && run === token) images.set(index, image);
      resolve(ok && !disposed && run === token);
    };
    pending.set(image, () => { image.src = ""; done(false); });
    image.onload = () => done(true);
    image.onerror = () => done(false);
    timer = window.setTimeout(() => { image.src = ""; done(false); }, index === 0 ? 3000 : 8000);
    const framePath = `../assets/hero-cine/movil/f${String(index).padStart(3, "0")}.webp`;
    const frameUrl = mobileFrames[framePath];
    if (!frameUrl) { done(false); return; }
    image.src = frameUrl;
  });
  const paint = () => {
    if (!context || !canvas || !images.size || !width || !height) return;
    const wanted = Math.round(current);
    let nearest = 0, distance = Infinity;
    images.forEach((_, index) => { const delta = Math.abs(index - wanted); if (delta < distance) { nearest = index; distance = delta; } });
    if (drawn === nearest) return;
    const image = images.get(nearest);
    if (!image) return;
    const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
    const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
    context.clearRect(0, 0, width, height);
    context.drawImage(image, (width - w) / 2, (height - h) * FORMATS[format ?? "movil"].anchorY, w, h);
    drawn = nearest;
  };
  const tick = () => {
    frame = 0;
    if (!active || !visible || document.hidden) return;
    const target = progress * 119;
    current += (target - current) * .2;
    if (Math.abs(target - current) < .05) current = target;
    paint();
    if (current !== target) schedule();
  };
  const schedule = () => { if (!frame && active && visible && !document.hidden) frame = requestAnimationFrame(tick); };
  const resize = () => {
    if (!active || !format || !stage || !canvas || !context) return;
    const rect = stage.getBoundingClientRect();
    width = rect.width; height = rect.height;
    if (!width || !height) return;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    const base = FORMATS[format];
    const scale = Math.max(width / base.width, height / base.height);
    const h = base.portrait * base.height * scale, w = .75 * h;
    const left = (width - base.width * scale) / 2 + base.center * base.width * scale - w / 2;
    const top = (height - base.height * scale) * base.anchorY + base.height * scale - h;
    const bounds = hero.getBoundingClientRect();
    media.style.left = `${left + rect.left - bounds.left}px`;
    media.style.top = `${top + rect.top - bounds.top}px`;
    media.style.width = `${w}px`; media.style.height = `${h}px`;
    drawn = -1; schedule();
  };
  const update = (value: number) => {
    if (!canvas || !copy || !hint) return;
    progress = value;
    const transition = fade(value, 0, .07);
    canvas.style.opacity = String(transition);
    // El canvas opaco va encima: ocultar el retrato antes dejaría una caída de opacidad en el fundido.
    media.style.opacity = transition < 1 ? "1" : "0";
    // El texto debe quedar inactivo antes de que el canvas opaco lo cubra por completo.
    copy.style.opacity = String(1 - fade(value, .02, .07));
    copy.inert = value >= .07 || originalInert;
    hint.style.opacity = String(1 - fade(value, .02, .03));
    const lens = value < .03 ? "true" : "false";
    if (root.dataset.cineLens !== lens) { root.dataset.cineLens = lens; root.dispatchEvent(new Event("hero:cine-change")); }
    const ranges = [[.30, .47], [.52, .69], [.74, .89], [.93, 1]];
    cards.forEach((card, index) => {
      const [start, end] = ranges[index];
      const opacity = Math.min(fade(value, start, start + .015), end === 1 ? 1 : 1 - fade(value, end - .015, end));
      card.style.opacity = String(opacity);
      card.style.visibility = opacity > 0 ? "visible" : "hidden";
      card.inert = opacity < .99;
    });
    schedule();
  };
  const deactivate = () => {
    token++; active = false; cancelAnimationFrame(frame); frame = 0;
    trigger?.kill(); trigger = null; observer?.disconnect(); observer = null; sizeObserver?.disconnect(); sizeObserver = null;
    pending.forEach((cancel) => cancel()); pending.clear();
    images.clear(); drawn = -1; current = 0; progress = 0;
    delete root.dataset.cine; delete root.dataset.cineLens; delete root.dataset.cineOff; format = null;
    root.dispatchEvent(new Event("hero:cine-change"));
    for (const prop of ["left", "top", "width", "height", "opacity"]) media.style.removeProperty(prop);
    copy?.style.removeProperty("opacity"); if (copy) copy.inert = originalInert;
    if (canvas) canvas.style.removeProperty("opacity");
    if (ui) ui.hidden = true;
    cards.forEach((card) => { card.style.removeProperty("opacity"); card.style.removeProperty("visibility"); card.inert = true; });
    queueScrollRefresh();
  };
  const preload = async (run: number) => {
    const phases = [
      Array.from({ length: 14 }, (_, i) => (i + 1) * 8),
      Array.from({ length: 119 }, (_, i) => i + 1).filter((i) => i % 8 !== 0),
    ];
    for (const indices of phases) {
      let next = 0;
      const worker = async () => { while (run === token && next < indices.length) { const index = indices[next++]; if (await load(index, run)) schedule(); } };
      await Promise.all(Array.from({ length: 6 }, worker));
    }
  };
  const activate = async () => {
    const wanted = pickFormat();
    // La hoja de estilos reserva la altura antes de cargar; si no habrá recorrido, hay que retirarla.
    if (!wanted || disposed || !stage || !canvas || !context || !copy || !ui || !hint) { if (!disposed) root.dataset.cineOff = "true"; settleInitial(); return; }
    const run = ++token;
    format = wanted;
    const loaded = await load(0, run);
    if (!loaded || disposed || run !== token || pickFormat() !== wanted) {
      if (!disposed && run === token) { format = null; root.dataset.cineOff = "true"; queueScrollRefresh(); }
      settleInitial(); return;
    }
    active = true; root.dataset.cine = wanted; ui.hidden = false; activeWidth = innerWidth;
    delete root.dataset.cineOff;
    resize();
    // La barra de desplazamiento aparece al crecer la página y estrecha el escenario sin evento resize.
    sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(stage);
    observer = new IntersectionObserver((entries) => { visible = entries.some((entry) => entry.isIntersecting); if (visible) schedule(); else { cancelAnimationFrame(frame); frame = 0; } });
    observer.observe(root);
    trigger = ScrollTrigger.create({ trigger: root, start: "top top", end: "bottom bottom", onUpdate: (self) => update(self.progress), onRefresh: (self) => update(self.progress) });
    update(trigger.progress); queueScrollRefresh();
    if (started) void preload(run);
    settleInitial();
  };
  const onFormatChange = () => {
    const wanted = pickFormat();
    if (wanted === format) return;
    // En el teléfono, la barra del navegador solo cambia la altura: no debe quitar el recorrido a media lectura.
    if (format === "movil" && !wanted && innerWidth === activeWidth && !matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    deactivate(); void activate();
  };
  mobileQuery.addEventListener("change", onFormatChange, { signal: abort.signal });
  document.addEventListener("visibilitychange", () => { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else schedule(); }, { signal: abort.signal });
  void activate();
  return {
    initial,
    start: () => { if (started) return; started = true; if (active) void preload(token); },
    dispose: () => { disposed = true; abort.abort(); deactivate(); settleInitial(); },
  };
}
