import { gsap } from "./animation";
import { HERO_TOKENS, sampleHero } from "./hero-ascii";

/** Monograma "GA" de bloques con esquinas cortadas, en una caja de 196 × 140. */
const MONOGRAM = "M22 0H90V42H60V30H32V110H60V86H48V62H90V140H22L0 118V22ZM118 0H174L196 22V140H162V104H130V140H96V22ZM130 30V74H162V30Z";
const MARK = { width: 196, height: 140 };
const SUNSET = [[0, 238, 241, 239], [.5, 190, 229, 211], [1, 143, 217, 189]];
/** Duración total y momentos clave, en segundos. */
const DURATION = 3;
const SOLID = .6;
const BURST = 1.15;
const FADE = 2.45;

type Pixel = {
  fromX: number; fromY: number; markX: number; markY: number; faceX: number; faceY: number;
  mark: number[]; face: number[]; faceAlpha: number; delay: number; swirl: number; char: string;
};

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const phase = (time: number, from: number, to: number) => clamp((time - from) / (to - from));
const easeOut = (value: number) => 1 - (1 - value) ** 3;
const easeInOut = (value: number) => value < .5 ? 4 * value ** 3 : 1 - (-2 * value + 2) ** 3 / 2;
const noise = (index: number, salt: number) => { const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453; return value - Math.floor(value); };

function sunset(position: number) {
  const value = clamp(position);
  const next = SUNSET.findIndex(([stop]) => value <= stop);
  if (next <= 0) return SUNSET[0].slice(1);
  const a = SUNSET[next - 1], b = SUNSET[next];
  const mix = (value - a[0]) / (b[0] - a[0]);
  return [1, 2, 3].map((channel) => a[channel] + (b[channel] - a[channel]) * mix);
}

/**
 * Píxeles que forman las iniciales y luego viajan hasta construir el retrato con código.
 * Debe llamarse dentro de un contexto GSAP; devuelve su limpieza.
 */
export function playIntroPixels(overlay: HTMLElement, image: HTMLImageElement, onComplete: () => void) {
  const canvas = overlay.querySelector<HTMLCanvasElement>("[data-intro-canvas]");
  const caption = overlay.querySelector<HTMLElement>("[data-intro-caption]");
  const context = canvas?.getContext("2d");
  if (!canvas || !caption || !context) return null;
  if (window.scrollY > 40) return null;

  const width = innerWidth, height = innerHeight;
  const ratio = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);

  // El conjunto formado por las iniciales y el nombre queda centrado en la ventana.
  const unit = Math.min(width * .7 / MARK.width, height * .42 / MARK.height, 2.8);
  const centerX = width / 2, centerY = height / 2 - 40;
  const left = centerX - MARK.width / 2 * unit, top = centerY - MARK.height / 2 * unit;
  caption.style.top = `${top + MARK.height * unit + 30}px`;

  const shape = new Path2D(MONOGRAM);
  const probe = document.createElement("canvas");
  const step = 2.4;
  probe.width = Math.ceil(MARK.width / step);
  probe.height = Math.ceil(MARK.height / step);
  const probeContext = probe.getContext("2d", { willReadFrequently: true });
  if (!probeContext) return null;
  probeContext.scale(1 / step, 1 / step);
  probeContext.fill(shape, "evenodd");
  const alpha = probeContext.getImageData(0, 0, probe.width, probe.height).data;
  const marks: { x: number; y: number }[] = [];
  for (let y = 0; y < probe.height; y++) {
    for (let x = 0; x < probe.width; x++) {
      if (alpha[(y * probe.width + x) * 4 + 3] > 128) marks.push({ x: x * step, y: y * step });
    }
  }
  if (!marks.length) return null;
  marks.sort((a, b) => a.x + noise(a.y, 1) * 18 - (b.x + noise(b.y, 1) * 18));
  const markSize = step * unit * .92;
  let faceSize = markSize;
  let pixels: Pixel[] = marks.map((mark, index) => {
    const angle = noise(index, 2) * Math.PI * 2;
    const reach = Math.hypot(width, height) * (.35 + noise(index, 3) * .35);
    const x = left + mark.x * unit, y = top + mark.y * unit;
    const color = sunset(mark.y / MARK.height);
    return {
      fromX: centerX + Math.cos(angle) * reach, fromY: centerY + Math.sin(angle) * reach,
      markX: x, markY: y, faceX: x, faceY: y, mark: color, face: color, faceAlpha: 0,
      delay: noise(index, 4), swirl: (noise(index, 5) - .5) * 2, char: "",
    };
  });
  let aimed = false;
  const aim = () => {
    aimed = true;
    if (window.scrollY > 40) { onComplete(); return; }
    const rect = image.getBoundingClientRect();
    if (!image.complete || !image.naturalWidth || !rect.width) return;
    const columns = width < 768 ? 58 : 86;
    const rows = Math.round(columns * rect.height / rect.width);
    const cells = sampleHero(image, columns, rows);
    if (!cells?.length) return;
    cells.sort((a, b) => a.x + noise(a.y, 6) * 14 - (b.x + noise(b.y, 6) * 14));
    const cell = rect.width / columns;
    faceSize = cell * 1.32;
    const sources = pixels;
    pixels = cells.map((target, index) => {
      const source = sources[Math.floor(index / cells.length * sources.length)];
      return {
        ...source,
        faceX: rect.left + target.x * cell, faceY: rect.top + target.y * rect.height / rows,
        face: [target.r * .72, target.g * .72, target.b * .72],
        char: target.char,
        faceAlpha: 1 - phase(target.y / rows, .78, 1),
        delay: target.y / rows * .75 + noise(index, 7) * .25, swirl: (noise(index, 8) - .5) * 2,
      };
    });
  };

  const background = context.createLinearGradient(0, 0, width * .15, height);
  [[0, "#3a8f79"], [.3, "#2f7a68"], [.65, "#14473a"], [1, "#0a1f1a"]].forEach(([stop, color]) => background.addColorStop(stop as number, color as string));
  const fill = context.createLinearGradient(0, 0, MARK.width * .35, MARK.height);
  SUNSET.forEach(([stop, r, g, b]) => fill.addColorStop(stop, `rgb(${r}, ${g}, ${b})`));

  const solid = (opacity: number, scale: number) => {
    context.save();
    context.globalAlpha = opacity;
    context.translate(centerX, centerY);
    context.scale(unit * scale, unit * scale);
    context.translate(-MARK.width / 2, -MARK.height / 2);
    context.lineJoin = "miter";
    context.strokeStyle = "#0a1f1a";
    context.lineWidth = 7;
    context.stroke(shape);
    context.fillStyle = fill;
    context.fill(shape, "evenodd");
    context.strokeStyle = "#eef1ef";
    context.lineWidth = 1.1;
    context.stroke(shape);
    context.restore();
  };

  const state = { time: 0 };
  const render = () => {
    const time = state.time;
    if (!aimed && time >= BURST) aim();
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    context.globalAlpha = 1;
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);
    context.globalAlpha = easeInOut(phase(time, BURST, BURST + .75));
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);

    const merged = time < BURST ? phase(time, SOLID, SOLID + .35) : 1 - phase(time, BURST, BURST + .18);
    context.font = `700 ${faceSize}px ui-monospace, Consolas, monospace`;
    context.textBaseline = "top";
    const tick = Math.floor(time * 12);

    for (let index = 0; index < pixels.length; index++) {
      const pixel = pixels[index];
      let x: number, y: number, size = markSize, color = pixel.mark, opacity: number, char = "";
      if (time < BURST) {
        const progress = easeOut(phase(time, pixel.delay * .15, pixel.delay * .15 + .45));
        x = pixel.fromX + (pixel.markX - pixel.fromX) * progress;
        y = pixel.fromY + (pixel.markY - pixel.fromY) * progress;
        size = markSize * (.45 + .55 * progress);
        opacity = progress * (1 - merged);
      } else {
        const progress = easeInOut(phase(time, BURST + pixel.delay * .38, BURST + pixel.delay * .38 + .67));
        const arc = Math.sin(progress * Math.PI) * pixel.swirl * 70;
        x = pixel.markX + (pixel.faceX - pixel.markX) * progress + arc;
        y = pixel.markY + (pixel.faceY - pixel.markY) * progress - arc * .6;
        size = markSize + (faceSize * .8 - markSize) * progress;
        color = pixel.mark.map((channel, part) => channel + (pixel.face[part] - channel) * progress);
        opacity = (1 - progress + progress * pixel.faceAlpha) * (1 - merged);
        if (progress > .55) char = noise(index, tick) < .035 ? HERO_TOKENS[(index + tick) % HERO_TOKENS.length] : pixel.char;
      }
      if (opacity <= .01) continue;
      context.globalAlpha = opacity;
      context.fillStyle = `rgb(${color[0] | 0}, ${color[1] | 0}, ${color[2] | 0})`;
      if (char) context.fillText(char, x, y); else context.fillRect(x, y, size, size);
    }

    if (merged > 0) solid(merged, 1 + phase(time, SOLID, BURST) * .035);
    context.globalAlpha = 1;
    overlay.style.opacity = String(1 - easeInOut(phase(time, FADE, DURATION)));

    const named = easeOut(phase(time, SOLID + .1, SOLID + .6));
    caption.style.opacity = String(named * (1 - phase(time, BURST - .1, BURST + .15)));
    caption.style.transform = `translateY(${(1 - named) * 12}px)`;
  };

  const abort = new AbortController();
  // Las posiciones dependen del tamaño de la ventana: si cambia, se muestra el sitio directamente.
  window.addEventListener("resize", () => { if (innerWidth !== width) onComplete(); }, { signal: abort.signal });
  window.addEventListener("scroll", () => { if (window.scrollY > 40) onComplete(); }, { passive: true, signal: abort.signal });

  render();
  overlay.style.background = "transparent";
  gsap.to(state, { time: DURATION, duration: DURATION, ease: "none", onUpdate: render, onComplete });

  return () => abort.abort();
}
