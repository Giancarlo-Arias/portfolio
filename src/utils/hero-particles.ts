import { BufferAttribute, BufferGeometry, CanvasTexture, Color, OrthographicCamera, Points, Scene, ShaderMaterial, WebGLRenderer } from "three";
import { ScrollTrigger } from "./animation";
import { HERO_TOKENS, sampleHero } from "./hero-ascii";

/** Crea el retrato de glifos y devuelve una función para liberar sus recursos. */
export function createHeroParticles(hero: HTMLElement, media: HTMLElement, image: HTMLImageElement, onFailure: () => void): () => void {
  const columns = 110;
  const rows = Math.ceil(columns * 4 / 3 * .6);
  const cells = sampleHero(image, columns, rows);
  if (!cells?.length) throw new Error("No se pudo muestrear el retrato");
  const atlas = document.createElement("canvas");
  const chars = Array.from(new Set(HERO_TOKENS));
  const tile = 64;
  atlas.width = tile * chars.length;
  atlas.height = tile;
  const ctx = atlas.getContext("2d");
  if (!ctx) throw new Error("No se pudo crear el atlas");
  ctx.fillStyle = "white";
  ctx.font = "52px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  chars.forEach((char, index) => ctx.fillText(char, index * tile + tile / 2, tile / 2));
  const texture = new CanvasTexture(atlas);
  const geometry = new BufferGeometry();
  const positions: number[] = [], colors: number[] = [], glyphs: number[] = [], offsets: number[] = [];
  for (const cell of cells) {
    const x = (cell.x + .5) / columns * 3 - 1.5;
    const y = 2 - (cell.y + .5) / rows * 4;
    const head = Math.max(0, 1 - ((x / .7) ** 2 + ((y - .8) / .9) ** 2));
    const torso = Math.max(0, 1 - ((x / 1.25) ** 2 + ((y + 1.05) / 1.4) ** 2));
    positions.push(x, y, (head * .35 + torso * .18 + (1 - cell.light) * .08));
    const color = new Color(`rgb(${Math.round(cell.r * .65)}, ${Math.round(cell.g * .65)}, ${Math.round(cell.b * .65)})`);
    colors.push(color.r, color.g, color.b);
    glyphs.push(chars.indexOf(cell.char));
    const seed = (cell.x * 73 + cell.y * 37) % 101 / 101;
    offsets.push((seed - .5) * 1.4, ((cell.y * 59 + cell.x * 17) % 101 / 101 - .5) * 1.2, ((cell.x + cell.y) % 3 - 1) * .8);
  }
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
  geometry.setAttribute("glyph", new BufferAttribute(new Float32Array(glyphs), 1));
  geometry.setAttribute("offset", new BufferAttribute(new Float32Array(offsets), 3));
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { atlas: { value: texture }, count: { value: chars.length }, progress: { value: 0 }, pointSize: { value: 1 } },
    vertexShader: `
      attribute vec3 color; attribute float glyph; attribute vec3 offset;
      uniform float progress; uniform float pointSize;
      varying vec3 vColor; varying float vGlyph; varying float vAlpha;
      void main() {
        vec3 p = position + offset * progress;
        vAlpha = progress; vColor = color; vGlyph = glyph;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = pointSize;
      }`,
    fragmentShader: `
      uniform sampler2D atlas; uniform float count;
      varying vec3 vColor; varying float vGlyph; varying float vAlpha;
      void main() {
        vec2 uv = vec2((vGlyph + gl_PointCoord.x) / count, 1.0 - gl_PointCoord.y);
        float alpha = texture2D(atlas, uv).a * vAlpha;
        gl_FragColor = vec4(vColor, alpha);
        #include <colorspace_fragment>
      }`,
  });
  let renderer: WebGLRenderer;
  try {
    const surface = document.createElement("canvas");
    const context = surface.getContext("webgl2", { alpha: true, antialias: true });
    if (!context) throw new Error("WebGL no está disponible");
    renderer = new WebGLRenderer({ canvas: surface, context, alpha: true, antialias: true });
  }
  catch (error) { geometry.dispose(); material.dispose(); texture.dispose(); throw error; }
  const canvas = renderer.domElement;
  canvas.dataset.particlesCanvas = "true";
  canvas.setAttribute("aria-hidden", "true");
  const scene = new Scene();
  const camera = new OrthographicCamera(-2.25, 2.25, 3, -3, .1, 20);
  camera.position.z = 10;
  const points = new Points(geometry, material);
  scene.add(points);
  let frame = 0, disposed = false, visible = true, progress = 0;
  let targetX = 0, targetY = 0;
  const abort = new AbortController();
  const draw = () => {
    frame = 0;
    if (disposed || !visible || document.hidden) return;
    points.rotation.y += (targetX - points.rotation.y) * .12;
    points.rotation.x += (targetY - points.rotation.x) * .12;
    try { renderer.render(scene, camera); } catch { fail(); return; }
    if (Math.abs(points.rotation.y - targetX) > .0001 || Math.abs(points.rotation.x - targetY) > .0001) schedule();
  };
  const schedule = () => { if (!frame && !disposed && visible && !document.hidden) frame = requestAnimationFrame(draw); };
  const resize = () => {
    const rect = media.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    renderer.setSize(rect.width * 1.5, rect.height * 1.5, false);
    material.uniforms.pointSize.value = rect.height / rows * renderer.getPixelRatio() * 1.25;
    schedule();
  };
  const root = hero.closest<HTMLElement>("[data-hero-root]");
  const move = (event: PointerEvent) => {
    if (root?.dataset.cine && root.dataset.cineLens !== "true") { leave(); return; }
    const bounds = hero.getBoundingClientRect();
    targetX = ((event.clientX - bounds.left) / bounds.width - .5) * .07;
    targetY = ((event.clientY - bounds.top) / bounds.height - .5) * .05;
    schedule();
  };
  const leave = () => { targetX = 0; targetY = 0; schedule(); };
  const observer = new IntersectionObserver((entries) => { visible = entries.some((entry) => entry.isIntersecting); if (visible) schedule(); else { cancelAnimationFrame(frame); frame = 0; } });
  const resizeObserver = new ResizeObserver(resize);
  const trigger = ScrollTrigger.create({ trigger: hero, start: "top top", end: "bottom top", scrub: true, onUpdate: (self) => { progress = root?.dataset.cine ? 0 : self.progress; material.uniforms.progress.value = progress; media.style.setProperty("--portrait-opacity", String(1 - progress)); schedule(); } });
  const dispose = () => {
    if (disposed) return;
    disposed = true; abort.abort(); cancelAnimationFrame(frame); observer.disconnect(); resizeObserver.disconnect(); trigger.kill();
    geometry.dispose(); material.dispose(); texture.dispose(); renderer.dispose(); renderer.forceContextLoss(); canvas.remove();
    delete media.dataset.particles; media.style.removeProperty("--portrait-opacity");
  };
  const fail = () => { dispose(); onFailure(); };
  canvas.addEventListener("webglcontextlost", (event) => { event.preventDefault(); fail(); }, { signal: abort.signal });
  root?.addEventListener("hero:cine-change", () => {
    if (root.dataset.cine) { progress = 0; material.uniforms.progress.value = 0; media.style.setProperty("--portrait-opacity", "1"); if (root.dataset.cineLens !== "true") leave(); else schedule(); }
  }, { signal: abort.signal });
  hero.addEventListener("pointermove", move, { signal: abort.signal });
  hero.addEventListener("pointerleave", leave, { signal: abort.signal });
  document.addEventListener("visibilitychange", () => { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else schedule(); }, { signal: abort.signal });
  media.append(canvas); media.dataset.particles = "true";
  observer.observe(hero); resizeObserver.observe(media); resize();
  return dispose;
}
