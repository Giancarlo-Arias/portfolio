/** Tamaño de la celda de muestreo, en píxeles CSS, y alturas del relieve que se dibujan. */
const CELL = 19;
const LEVELS = [.3, .4, .5, .6, .7];
const FRAME = 1000 / 24;

const hash = (x: number, y: number, z: number) => {
  const value = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return value - Math.floor(value);
};
const smooth = (value: number) => value * value * (3 - 2 * value);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Ruido suave en tres dimensiones; la tercera es el tiempo. */
function noise(x: number, y: number, z: number) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = smooth(x - ix), fy = smooth(y - iy), fz = smooth(z - iz);
  const low = mix(mix(hash(ix, iy, iz), hash(ix + 1, iy, iz), fx), mix(hash(ix, iy + 1, iz), hash(ix + 1, iy + 1, iz), fx), fy);
  const high = mix(mix(hash(ix, iy, iz + 1), hash(ix + 1, iy, iz + 1), fx), mix(hash(ix, iy + 1, iz + 1), hash(ix + 1, iy + 1, iz + 1), fx), fy);
  return mix(low, high, fz);
}

/**
 * Curvas de nivel que se mueven despacio detrás del retrato sobre el fondo.
 * Devuelve su limpieza.
 */
export function createFondoLineas(canvas: HTMLCanvasElement, color = "rgba(15, 43, 36, .13)") {
  const context = canvas.getContext("2d");
  const host = canvas.closest<HTMLElement>("[data-hero-root]");
  if (!context || !host) return () => {};

  const abort = new AbortController();
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let width = 0, height = 0, columns = 0, rows = 0, frame = 0, last = 0, clock = 0;
  let field = new Float32Array(0);
  let visible = true;

  const draw = (step: number) => {
    if (!width || !height) return;
    clock += step * .000045;
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const x = column * CELL, y = row * CELL;
        const value = noise(x / 420 + clock * .6, y / 420, clock) * .82 + noise(x / 170, y / 170 - clock, clock * 1.4) * .18;
        field[row * columns + column] = value;
      }
    }

    context.clearRect(0, 0, width, height);
    context.beginPath();
    let px = 0, py = 0, count = 0;
    const segment = (sx: number, sy: number) => {
      if (count % 2 === 0) { px = sx; py = sy; }
      else { context.moveTo(px, py); context.lineTo(sx, sy); }
      count++;
    };
    for (const level of LEVELS) {
      for (let row = 0; row < rows - 1; row++) {
        for (let column = 0; column < columns - 1; column++) {
          const index = row * columns + column;
          const a = field[index], b = field[index + 1], c = field[index + columns + 1], d = field[index + columns];
          const above = (a > level ? 1 : 0) | (b > level ? 2 : 0) | (c > level ? 4 : 0) | (d > level ? 8 : 0);
          if (above === 0 || above === 15) continue;
          const x = column * CELL, y = row * CELL;
          count = 0;
          if ((a > level) !== (b > level)) segment(x + CELL * (level - a) / (b - a), y);
          if ((b > level) !== (c > level)) segment(x + CELL, y + CELL * (level - b) / (c - b));
          if ((d > level) !== (c > level)) segment(x + CELL * (level - d) / (c - d), y + CELL);
          if ((a > level) !== (d > level)) segment(x, y + CELL * (level - a) / (d - a));
        }
      }
    }
    context.stroke();
  };

  const enabled = () => canvas.hasAttribute("data-dark-lineas") ? host.dataset.heroDarkLines !== "off" : host.dataset.heroCardLines !== "off";
  const loop = (now: number) => {
    frame = 0;
    if (!visible || document.hidden || still.matches || !enabled()) return;
    if (now - last >= FRAME) { draw(last ? Math.min(100, now - last) : FRAME); last = now; }
    schedule();
  };
  const schedule = () => { if (!frame && visible && !document.hidden && !still.matches && enabled()) frame = requestAnimationFrame(loop); };
  const stop = () => { cancelAnimationFrame(frame); frame = 0; last = 0; };

  const resize = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(devicePixelRatio || 1, 1.25);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.strokeStyle = color;
    context.lineWidth = 1;
    context.lineCap = "round";
    columns = Math.ceil(width / CELL) + 1;
    rows = Math.ceil(height / CELL) + 1;
    field = new Float32Array(columns * rows);
    draw(0);
    schedule();
  };

  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas);
  const views = new IntersectionObserver((entries) => {
    visible = entries.some((entry) => entry.isIntersecting);
    if (visible) schedule(); else stop();
  });
  views.observe(canvas);

  const state = new MutationObserver(() => { if (enabled()) schedule(); else stop(); });
  state.observe(host, { attributes: true, attributeFilter: ["data-hero-dark-lines", "data-hero-card-lines"] });
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); else schedule(); }, { signal: abort.signal });
  // Con movimiento reducido queda una sola imagen fija.
  still.addEventListener("change", () => { if (still.matches) stop(); else schedule(); }, { signal: abort.signal });

  return () => {
    abort.abort();
    sizes.disconnect();
    views.disconnect();
    state.disconnect();
    stop();
  };
}
