import * as THREE from "three";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import modelUrl from "../assets/3d/escritorio.glb?url";
import casco from "../assets/3d/casco.webp?url";
import lados from "../assets/3d/lados.webp?url";
import mueble from "../assets/3d/mueble.webp?url";
import props from "../assets/3d/props.webp?url";
import { gsap, onAstroPageLoad, prefersReducedMotion } from "./animation";

type View = "desk" | "projects" | "about" | "contact";
type Project = { name: string; url: string; media: string; type: string; note: string; crop: string };

/* Las medidas vienen de Blender: (x, y, z) de Blender es (x, z, -y) aquí. */
const BAKED: Record<string, string> = { casco, lados, mueble, props };
const SCREEN = { x: .02, y: 1.135, z: -.505, w: .41, h: .31 };

/** Construye y administra el escritorio 3D por cada visita a la página. */
const initDeskScene = () => {
  const root = document.querySelector<HTMLElement>("[data-desk]");
  const canvas = root?.querySelector<HTMLCanvasElement>("canvas");
  if (!root || !canvas || root.dataset.ready) return;
  root.dataset.ready = "true";
  document.documentElement.dataset.tono = "oscuro";
  const loading = root.querySelector<HTMLElement>("[data-loading]");
  const fallback = root.querySelector<HTMLElement>("[data-fallback]");
  const controls = root.querySelector<HTMLElement>("[data-controls]");
  const tip = root.querySelector<HTMLElement>("[data-tip]");
  const fail = () => { if (loading) loading.hidden = true; if (controls) controls.hidden = true; if (fallback) fallback.hidden = false; };
  const loadingTimeout = window.setTimeout(fail, 20000);
  let renderer: THREE.WebGLRenderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }); }
  catch {
    window.clearTimeout(loadingTimeout);
    fail();
    document.addEventListener("astro:before-swap", () => { delete document.documentElement.dataset.tono; delete root.dataset.ready; }, { once: true });
    return;
  }
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#05070d");
  const camera = new THREE.PerspectiveCamera(36, 1, .05, 60);
  const abort = new AbortController(), { signal } = abort;
  const still = prefersReducedMotion();
  let frame = 0, visible = true, lost = false, disposed = false, ready = false, projectIndex = 0, minute = -1, blink = -1;
  let view: View = "desk";
  const pointer = new THREE.Vector2(), smooth = new THREE.Vector2(), raycaster = new THREE.Raycaster();
  const aim = new THREE.Vector3(), cameraPosition = new THREE.Vector3();
  const interactive: THREE.Object3D[] = [], videos: HTMLVideoElement[] = [];
  const textures = new Set<THREE.Texture>();
  const projects: Project[] = Array.from(root.querySelectorAll<HTMLElement>("[data-desk-project]"), (el) => ({ name: el.dataset.name ?? "", url: el.dataset.url ?? "", media: el.dataset.media ?? "", type: el.dataset.type ?? "", note: el.dataset.note ?? "", crop: el.dataset.crop ?? "" }));
  const labels: Record<View, string> = { desk: "", projects: root.dataset.works ?? "", about: root.dataset.about ?? "", contact: root.dataset.contact ?? "" };

  /* ---------- ayudas ---------- */
  const painted = (w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void) => {
    const surface = document.createElement("canvas"); surface.width = w; surface.height = h;
    const ctx = surface.getContext("2d");
    if (ctx) paint(ctx);
    const texture = new THREE.CanvasTexture(surface); texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy(); textures.add(texture);
    return { texture, redraw: (next: (ctx: CanvasRenderingContext2D) => void) => { if (ctx) { ctx.clearRect(0, 0, w, h); next(ctx); texture.needsUpdate = true; } } };
  };
  const plane = (w: number, h: number, x: number, y: number, z: number, map: THREE.Texture | null, extra: THREE.MeshBasicMaterialParameters = {}) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false, ...extra }));
    mesh.position.set(x, y, z); scene.add(mesh); return mesh;
  };
  const glowMap = painted(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.25, "rgba(255,255,255,.45)"); g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  }).texture;
  const glow = (color: string, size: number, x: number, y: number, z: number, opacity = .6) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    sprite.position.set(x, y, z); sprite.scale.set(size, size, 1); scene.add(sprite); return sprite;
  };
  const hotspot = (target: View, w: number, h: number, d: number, x: number, y: number, z: number) => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false }));
    box.position.set(x, y, z); box.userData.view = target; scene.add(box); interactive.push(box);
  };

  /* ---------- pantalla ---------- */
  const name = root.dataset.name ?? "", role = root.dataset.role ?? "";
  const BOOT = 2.6;
  const bootLines = ["> boot portfolio.sys", "memoria ........ OK", "react astro .net ... OK", "> run " + name.toLowerCase().replace(/\s+/g, "-")];
  const drawBoot = (progress: number) => (ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = "#020a1c"; ctx.fillRect(0, 0, 820, 620);
    ctx.fillStyle = "#7dffb0"; ctx.textAlign = "left"; ctx.font = "36px ui-monospace, Consolas, monospace";
    let left = Math.floor(progress * bootLines.join("").length * 1.1);
    bootLines.forEach((line, i) => { if (left > 0) ctx.fillText(line.slice(0, left), 50, 110 + i * 70, 720); left -= line.length; });
    ctx.fillRect(50, 520, 720 * progress, 18);
  };
  const drawHome = (cursor: boolean, roll = -200) => (ctx: CanvasRenderingContext2D) => {
    const g = ctx.createRadialGradient(410, 300, 40, 410, 310, 520);
    g.addColorStop(0, "#2f6bff"); g.addColorStop(1, "#0a1f6e");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 820, 620);
    ctx.fillStyle = "#cfe0ff"; ctx.font = "26px ui-monospace, Consolas, monospace"; ctx.textAlign = "left"; ctx.fillText(">_ portfolio v2026", 44, 70);
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "800 104px system-ui, sans-serif";
    const [first = "", ...rest] = name.toUpperCase().split(" ");
    ctx.fillText(first, 410, 290, 730); ctx.fillText(rest.join(" "), 410, 395, 730);
    ctx.fillStyle = "#bcd2ff"; ctx.font = "34px ui-monospace, Consolas, monospace"; ctx.fillText(role + (cursor ? "▍" : " "), 410, 480, 740);
    ctx.fillStyle = "rgba(0,0,0,.14)"; for (let y = 0; y < 620; y += 5) ctx.fillRect(0, y, 820, 2);
    // banda de barrido que baja por el tubo
    const band = ctx.createLinearGradient(0, roll - 90, 0, roll + 90);
    band.addColorStop(0, "rgba(190,220,255,0)"); band.addColorStop(.5, "rgba(190,220,255,.11)"); band.addColorStop(1, "rgba(190,220,255,0)");
    ctx.fillStyle = band; ctx.fillRect(0, roll - 90, 820, 180);
  };
  const home = painted(820, 620, drawHome(true));
  plane(SCREEN.w, SCREEN.h, SCREEN.x, SCREEN.y, SCREEN.z - .001, null, { color: "#02040a" });
  const screen = plane(SCREEN.w, SCREEN.h, SCREEN.x, SCREEN.y, SCREEN.z, home.texture);
  const glare = painted(256, 192, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 200, 192);
    g.addColorStop(0, "rgba(255,255,255,.16)"); g.addColorStop(.45, "rgba(255,255,255,.02)"); g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 192);
  });
  plane(SCREEN.w, SCREEN.h, SCREEN.x, SCREEN.y, SCREEN.z + .002, glare.texture, { transparent: true, depthWrite: false });
  glow("#2f6bff", .85, SCREEN.x, SCREEN.y, -.46, .16);
  hotspot("projects", .54, .46, .1, SCREEN.x, SCREEN.y, -.49);

  const screenTextures = projects.map((project) => {
    if (project.type === "video") {
      const video = document.createElement("video"); video.src = project.media; video.muted = true; video.loop = true; video.playsInline = true; video.preload = "metadata"; videos.push(video);
      video.addEventListener("loadeddata", () => { if (still && video.duration > .1) video.currentTime = .1; render(); }, { signal });
      video.addEventListener("seeked", () => render(), { signal });
      const texture = new THREE.VideoTexture(video); texture.colorSpace = THREE.SRGBColorSpace;
      if (project.crop === "wide") { texture.repeat.x = .9; texture.offset.x = .05; }
      textures.add(texture); return texture;
    }
    const texture = new THREE.TextureLoader().load(project.media, () => render()); texture.colorSpace = THREE.SRGBColorSpace; texture.repeat.set(1, .2); texture.offset.y = .8; textures.add(texture); return texture;
  });

  /* ---------- rótulo de puntos con marquesina ---------- */
  const signTop = root.dataset.signOne ?? "";
  const ticker = [root.dataset.signTwo ?? "", ...projects.map((project) => project.name)].join("  ★  ").toUpperCase() + "  ★  ";
  const textMap = (width: number, paint: (ctx: CanvasRenderingContext2D) => void) => {
    const made = painted(width, 29, paint).texture;
    made.colorSpace = THREE.NoColorSpace; made.magFilter = made.minFilter = THREE.NearestFilter; made.generateMipmaps = false;
    return made;
  };
  const measure = document.createElement("canvas").getContext("2d");
  const font = "700 19px ui-monospace, Consolas, monospace";
  if (measure) measure.font = font;
  const tickerWidth = Math.min(2048, Math.max(220, Math.ceil(measure?.measureText(ticker).width ?? 440)));
  const words = (text: string, x: number, align: CanvasTextAlign, max: number) => (ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = "#fff"; ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.font = font; ctx.fillText(text, x, 16, max);
  };
  const scroll = { value: 0 };
  const signMaterial = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { top: { value: textMap(220, words(signTop, 110, "center", 212)) }, bottom: { value: textMap(tickerWidth, words(ticker, 0, "left", tickerWidth)) }, width: { value: tickerWidth }, scroll },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `
      varying vec2 vUv; uniform sampler2D top, bottom; uniform float width, scroll;
      void main(){
        vec2 grid = vUv * vec2(220., 58.), cell = floor(grid);
        float upper = step(29., cell.y), row = (mod(cell.y, 29.) + .5) / 29.;
        float on = upper > .5 ? texture2D(top, vec2((cell.x + .5) / 220., row)).a
          : texture2D(bottom, vec2(fract((cell.x + floor(scroll) + .5) / width), row)).a;
        on = step(.4, on);
        float dotShape = mix(smoothstep(.5, .28, length(fract(grid) - .5)), .8, smoothstep(.3, .75, fwidth(grid.x)));
        vec3 lit = mix(vec3(1., .52, .18), vec3(1., .82, .55), upper);
        gl_FragColor = vec4(mix(vec3(1., .6, .3), lit * 1.25, on), dotShape * mix(.07, 1., on));
        #include <colorspace_fragment>
      }`,
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.08, .285), signMaterial);
  sign.position.set(-.62, 1.89, -.943); scene.add(sign);
  glow("#ffb45e", 1.3, -.62, 1.89, -.9, .13);
  hotspot("about", 1.14, 1.1, .08, -.62, 1.5, -.95);

  /* ---------- reloj y tarjetas ---------- */
  const digits = (value: string) => (ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = "#11141b"; ctx.fillRect(0, 0, 200, 176);
    ctx.fillStyle = "#f3efe6"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = "700 122px system-ui, sans-serif"; ctx.fillText(value, 100, 94);
    ctx.fillStyle = "#05060a"; ctx.fillRect(0, 86, 200, 4);
  };
  const hours = painted(200, 176, digits("00")), minutes = painted(200, 176, digits("00"));
  plane(.1, .088, -.532, .838, -.563, hours.texture); plane(.1, .088, -.408, .838, -.563, minutes.texture);

  const card = (text: string, background: string, ink: string) => painted(570, 210, (ctx) => {
    ctx.fillStyle = background; ctx.beginPath(); ctx.roundRect(0, 0, 570, 210, 22); ctx.fill();
    ctx.fillStyle = ink; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = "800 82px system-ui, sans-serif"; ctx.fillText(text.toUpperCase(), 285, 108, 520);
  }).texture;
  const message = plane(.19, .07, -.7, .807, -.17, card(root.dataset.card ?? "", "#efe6d6", "#1d2433"), { transparent: true, color: "#d9d2c8" });
  message.rotation.x = -.22;
  hotspot("contact", .23, .12, .12, -.7, .81, -.17);
  plane(.21, .045, .66, .8, -.422, card(labels.projects, "#10151f", "#ffd9a0"), { transparent: true });
  hotspot("projects", .29, .2, .16, .66, .86, -.5);
  const note = plane(.16, .056, .72, .79, -.17, card(labels.about, "#c9482f", "#fff6ea"), { transparent: true, color: "#cfc7bd" });
  note.rotation.set(-Math.PI / 2, 0, .16);
  hotspot("about", .22, .06, .29, .72, .79, -.23);

  /* ---------- ventana con ciudad y lluvia ---------- */
  const city = painted(700, 750, (ctx) => {
    const sky = ctx.createLinearGradient(0, 0, 0, 750);
    sky.addColorStop(0, "#0a1230"); sky.addColorStop(.55, "#23346a"); sky.addColorStop(1, "#6a4a72");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 700, 750);
    let seed = 11; const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const [base, color, blur] of [[330, "#1a2750", 5], [440, "#0e1834", 3], [560, "#080e20", 1.5]] as const) {
      for (let x = -20; x < 700;) {
        const w = 55 + random() * 75, top = base - random() * 170;
        ctx.filter = `blur(${blur}px)`; ctx.fillStyle = color; ctx.fillRect(x, top, w, 750 - top);
        for (let y = top + 16; y < 740; y += 24) for (let wx = x + 9; wx < x + w - 12; wx += 19) {
          if (random() > .24) continue;
          ctx.fillStyle = random() > .3 ? "#ffcf86" : "#9fd0ff"; ctx.fillRect(wx, y, 8, 11);
        }
        x += w + 4;
      }
    }
    ctx.filter = "blur(6px)";
    for (let i = 0; i < 46; i++) {
      ctx.fillStyle = ["rgba(255,196,110,.5)", "rgba(120,190,255,.45)", "rgba(255,110,120,.4)"][i % 3];
      ctx.beginPath(); ctx.arc(random() * 700, 520 + random() * 210, 4 + random() * 11, 0, Math.PI * 2); ctx.fill();
    }
    ctx.filter = "none";
  });
  const clock = { value: 0 };
  const flash = { value: 0 };
  const glass = new THREE.ShaderMaterial({
    uniforms: { map: { value: city.texture }, time: clock, flash },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `
      varying vec2 vUv; uniform sampler2D map; uniform float time, flash;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }
      float rain(vec2 uv, float cols, float speed){
        vec2 p = vec2((uv.x + uv.y * .12) * cols, uv.y * 7. + time * speed);
        float column = floor(p.x); p.y += hash(vec2(column, 3.)) * 17.;
        float drop = step(.8, hash(vec2(column, floor(p.y))));
        return drop * smoothstep(.12, 0., abs(fract(p.x) - .5)) * smoothstep(0., .8, fract(p.y)) * smoothstep(1., .8, fract(p.y));
      }
      void main(){
        vec2 cell = floor(vUv * vec2(42., 46.));
        vec2 local = fract(vUv * vec2(42., 46.)) - .5;
        float bead = step(.93, hash(cell)) * smoothstep(.34, .1, length(local));
        vec3 color = texture2D(map, vUv + local * bead * .06).rgb;
        color += vec3(.55, .68, .95) * (rain(vUv, 90., 5.5) * .22 + rain(vUv, 150., 8.) * .12 + bead * .12);
        color = mix(color, vec3(.62, .72, 1.), flash * (.25 + .5 * vUv.y));
        gl_FragColor = vec4(color, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const window3d = new THREE.Mesh(new THREE.PlaneGeometry(1.34, 1.4), glass);
  window3d.position.set(.93, 1.71, -1.145); scene.add(window3d);

  /* ---------- luces vivas, vapor, holograma y polvo ---------- */
  const bulbs = Array.from({ length: 13 }, (_, i) => glow("#ffb04d", .09, .28 + i * (1.3 / 12), 2.389 - .045 * Math.abs(Math.sin(i * Math.PI / 4)), -.88, .75));
  glow("#ffa755", .5, .74, 1.41, -.45, .4);
  glow("#3dff8a", .05, .28, .85, -.445, .8);
  glow("#4cc4ff", .4, .46, .84, -.76, .5);
  const hologram = new THREE.Group(); hologram.position.set(.46, .96, -.76);
  const wire = new THREE.LineBasicMaterial({ color: "#7fe0ff", transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false });
  const gem = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(.085, 1)), wire);
  const ring = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 64 }, (_, i) => new THREE.Vector3(Math.cos(i / 64 * Math.PI * 2) * .13, 0, Math.sin(i / 64 * Math.PI * 2) * .13))), wire);
  const code = new THREE.Sprite(new THREE.SpriteMaterial({ map: painted(256, 128, (ctx) => { ctx.fillStyle = "#cdf5ff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = "800 86px ui-monospace, Consolas, monospace"; ctx.fillText("</>", 128, 68); }).texture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  code.scale.set(.11, .055, 1);
  hologram.add(gem, ring, code); scene.add(hologram);
  const steam = Array.from({ length: 5 }, (_, i) => ({ sprite: glow("#cfd8ea", .06, -.45, .87, -.3, 0), phase: i / 5 }));
  const dustPositions = new Float32Array(160 * 3);
  for (let i = 0; i < 160; i++) dustPositions.set([.15 + ((i * .61803) % 1) * 1.1, .8 + ((i * .37) % 1) * .8, -.75 + ((i * .71) % 1) * .65], i * 3);
  const dustGeometry = new THREE.BufferGeometry(); dustGeometry.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
  const dust = new THREE.Points(dustGeometry, new THREE.PointsMaterial({ map: glowMap, color: "#ffcf96", size: .012, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(dust);

  /* ---------- avión de papel, disco duro y brillo al señalar ---------- */
  const planeGeometry = new THREE.BufferGeometry();
  planeGeometry.setAttribute("position", new THREE.Float32BufferAttribute([
    .075, 0, 0, -.055, .006, .05, -.045, 0, .004,
    .075, 0, 0, -.045, 0, -.004, -.055, .006, -.05,
    .075, 0, 0, -.045, 0, .004, -.045, -.028, 0,
  ], 3));
  const paperPlane = new THREE.Mesh(planeGeometry, new THREE.MeshBasicMaterial({ color: "#b9c4dc", side: THREE.DoubleSide, toneMapped: false }));
  paperPlane.visible = false; scene.add(paperPlane);
  const disk = glow("#ffab3d", .035, .24, .85, -.445, 0);
  const halo = glow("#9cc4ff", .5, 0, 0, 0, 0);
  const haloAt: Record<View, [number, number, number]> = { desk: [0, 0, 0], projects: [SCREEN.x, SCREEN.y, -.44], about: [-.62, 1.4, -.85], contact: [-.7, .82, -.13] };
  let hovered: View | undefined, bootStart = -1, painting = 0;

  /* ---------- resplandor y lente ---------- */
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .5, .6, .8);
  const lens = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, time: { value: 0 }, blur: { value: 1 }, texel: { value: new THREE.Vector2() } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `
      varying vec2 vUv; uniform sampler2D tDiffuse; uniform float time, blur; uniform vec2 texel;
      void main(){
        vec2 off = vUv - vec2(.5, .47);
        // enfoque en la franja del monitor; arriba, abajo y esquinas se suavizan
        float soft = smoothstep(.2, .55, abs(off.y)) * .8 + smoothstep(.36, .62, abs(off.x)) * .5;
        float radius = soft * blur * 5.;
        vec3 color = texture2D(tDiffuse, vUv).rgb;
        for (int i = 0; i < 12; i++) {
          float angle = float(i) * 2.39996, r = sqrt((float(i) + .5) / 12.) * radius;
          color += texture2D(tDiffuse, vUv + vec2(cos(angle), sin(angle)) * r * texel).rgb;
        }
        color /= 13.;
        vec2 shift = off * dot(off, off) * .006;
        color.r = mix(color.r, texture2D(tDiffuse, vUv + shift).r, .5);
        color.b = mix(color.b, texture2D(tDiffuse, vUv - shift).b, .5);
        float light = dot(color, vec3(.299, .587, .114));
        color *= mix(vec3(.94, .98, 1.09), vec3(1.08, 1., .92), smoothstep(.1, .7, light));
        color = (color - .5) * 1.05 + .505;
        color *= 1. - smoothstep(.34, .9, length(off * vec2(1., 1.15))) * .5;
        color += (fract(sin(dot(vUv * vec2(1234.5, 987.6) + fract(time), vec2(12.9898, 78.233))) * 43758.5453) - .5) * .035;
        gl_FragColor = vec4(color, 1.);
      }`,
  });
  const output = new OutputPass();
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(output); composer.addPass(lens);

  /* ---------- cámara y vistas ---------- */
  const panelName = root.querySelector<HTMLElement>("[data-project-name]");
  const panelNote = root.querySelector<HTMLElement>("[data-project-note]");
  const open = root.querySelector<HTMLAnchorElement>("[data-open]");
  const showScreen = () => {
    // En la vista general se ve el saludo; al acercarse, el proyecto sin recortarlo.
    const material = screen.material as THREE.MeshBasicMaterial;
    const project = view === "projects" ? projects[projectIndex] : undefined;
    material.map = project ? screenTextures[projectIndex] ?? null : home.texture;
    screen.scale.y = project ? (SCREEN.w / 1.6) / SCREEN.h : 1;
    material.needsUpdate = true;
    videos.forEach((video) => video.pause());
    if (project && !still && visible && !document.hidden && !lost) void videos.find((video) => video.getAttribute("src") === project.media)?.play().catch(() => {});
  };
  const selectProject = (index: number) => {
    projectIndex = (index + projects.length) % projects.length;
    const project = projects[projectIndex]; if (!project) return;
    if (panelName) panelName.textContent = project.name;
    if (panelNote) { panelNote.textContent = project.note; panelNote.hidden = !project.note; }
    if (open) open.href = project.url;
    showScreen(); render();
  };
  const poses: Record<View, { center: [number, number, number]; width: number; height: number; direction: [number, number, number]; lift: number }> = {
    desk: { center: [.02, 1.39, -.62], width: 2.55, height: 1.76, direction: [.02, .13, 1], lift: .1 },
    projects: { center: [SCREEN.x, SCREEN.y, SCREEN.z], width: .62, height: .5, direction: [0, .03, 1], lift: .13 },
    about: { center: [-.62, 1.55, -.96], width: 1.24, height: 1.05, direction: [.08, .02, 1], lift: .13 },
    contact: { center: [-.68, .85, -.2], width: .66, height: .42, direction: [-.05, .42, 1], lift: .13 },
  };
  const destination = () => {
    const pose = poses[view], tangent = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const narrow = camera.aspect < .8;
    const width = view === "desk" && narrow ? 1.62 : pose.width;
    const distance = Math.max(pose.height / (2 * tangent * (view === "desk" ? .98 : .66)), width / (2 * tangent * camera.aspect));
    const target = new THREE.Vector3(...pose.center);
    if (view === "desk" && narrow) target.x -= .16;
    target.y -= distance * tangent * pose.lift * (narrow && view === "desk" ? .6 : 1);
    return { target, position: target.clone().add(new THREE.Vector3(...pose.direction).normalize().multiplyScalar(distance)) };
  };
  const fit = (animate: boolean, duration = 1.2) => {
    const { target, position } = destination();
    gsap.killTweensOf([cameraPosition, aim]);
    if (animate && !still) {
      gsap.to(cameraPosition, { x: position.x, y: position.y, z: position.z, duration, ease: "power3.inOut" });
      gsap.to(aim, { x: target.x, y: target.y, z: target.z, duration, ease: "power3.inOut" });
    } else { cameraPosition.copy(position); aim.copy(target); render(); }
  };
  const setView = (next: View) => {
    view = next;
    root.querySelectorAll<HTMLButtonElement>("[data-view]").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.view === view)));
    root.querySelectorAll<HTMLElement>("[data-desk-panel]").forEach((panel) => { panel.hidden = panel.dataset.deskPanel !== view; });
    if (tip) tip.hidden = true;
    gsap.to(lens.uniforms.blur, { value: view === "desk" ? 1 : .2, duration: still ? 0 : 1, overwrite: true });
    hovered = undefined;
    showScreen(); fit(true); render();
  };

  function render() {
    if (disposed || lost || !visible || document.hidden || !ready) return;
    camera.position.copy(cameraPosition);
    if (!still && view === "desk") { camera.position.x += smooth.x * .13; camera.position.y += smooth.y * .07; }
    camera.lookAt(aim);
    composer.render();
  }
  const tick = (seconds: number) => {
    const now = new Date();
    if (now.getMinutes() !== minute) {
      minute = now.getMinutes();
      hours.redraw(digits(String(now.getHours()).padStart(2, "0"))); minutes.redraw(digits(String(minute).padStart(2, "0")));
    }
    if (still) { if (blink < 0) { blink = 0; home.redraw(drawHome(true)); } return; }
    if (bootStart < 0) bootStart = seconds;
    const step = Math.floor(seconds * 20);
    if (step === painting) return;
    painting = step;
    const since = seconds - bootStart;
    if (since < BOOT) home.redraw(drawBoot(since / BOOT));
    else home.redraw(drawHome(Math.floor(seconds * 2) % 2 === 0, (seconds * 130) % 900 - 90));
  };
  const loop = (time: number) => {
    frame = 0;
    if (disposed || lost || !visible || document.hidden || still) return;
    const seconds = time * .001;
    clock.value = seconds % 600;
    smooth.lerp(pointer, .06);
    tick(seconds);
    scroll.value = (seconds * 22) % tickerWidth;
    lens.uniforms.time.value = seconds % 10;
    // relámpago doble cada pocos segundos
    const storm = (seconds + 6) % 13;
    flash.value = storm < .09 ? .9 : storm > .22 && storm < .34 ? .55 : Math.max(0, flash.value - .08);
    const flight = (seconds % 19) / 5.5;
    paperPlane.visible = view === "desk" && flight < 1;
    if (paperPlane.visible) {
      paperPlane.position.set(-1.9 + flight * 3.9, 1.72 + Math.sin(flight * 9) * .09 - flight * .12, -.55 + Math.sin(flight * 5) * .18);
      paperPlane.rotation.set(Math.sin(flight * 11) * .35, -Math.cos(flight * 5) * .22, Math.cos(flight * 9) * .25);
    }
    disk.material.opacity = Math.sin(seconds * 31) * Math.sin(seconds * 7.3) > .35 ? .9 : .05;
    if (hovered && hovered !== "desk") halo.position.set(...haloAt[hovered]);
    halo.material.opacity += ((hovered && hovered !== view ? .2 + Math.sin(seconds * 5) * .05 : 0) - halo.material.opacity) * .12;
    gem.rotation.set(seconds * .35, seconds * .55, 0); ring.rotation.set(Math.sin(seconds * .7) * .35, seconds * .3, .2);
    code.position.y = Math.sin(seconds * 1.4) * .008;
    bulbs.forEach((bulb, i) => { bulb.material.opacity = .6 + Math.sin(seconds * 1.8 + i * 1.9) * .2; });
    steam.forEach(({ sprite, phase }) => {
      const t = (seconds * .22 + phase) % 1;
      sprite.position.set(-.45 + Math.sin(t * 7 + phase * 9) * .012, .865 + t * .16, -.3);
      sprite.scale.setScalar(.03 + t * .07); sprite.material.opacity = Math.sin(t * Math.PI) * .13;
    });
    dust.rotation.y = Math.sin(seconds * .08) * .02; dust.position.y = Math.sin(seconds * .25) * .018;
    const project = projects[projectIndex], texture = screenTextures[projectIndex];
    if (project?.crop === "tall" && texture && view === "projects") texture.offset.y = .8 - (Math.sin(time * .00012) * .5 + .5) * .65;
    render(); frame = requestAnimationFrame(loop);
  };
  const resume = () => {
    cancelAnimationFrame(frame); frame = 0; showScreen();
    if (visible && !document.hidden && !lost && ready) { render(); if (!still) frame = requestAnimationFrame(loop); }
  };
  const resize = () => {
    const width = root.clientWidth, height = root.clientHeight; if (!width || !height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 700 ? 1.6 : 2));
    renderer.setSize(width, height, false);
    composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(width, height);
    lens.uniforms.texel.value.set(1 / width, 1 / height); camera.aspect = width / height; camera.updateProjectionMatrix(); fit(false);
  };

  /* ---------- carga del modelo horneado ---------- */
  const draco = new DRACOLoader(); draco.setDecoderPath("/draco/");
  const loader = new GLTFLoader(); loader.setDRACOLoader(draco);
  const textureLoader = new THREE.TextureLoader();
  const maps = Promise.all(Object.entries(BAKED).map(async ([key, url]) => {
    const texture = await textureLoader.loadAsync(url);
    texture.colorSpace = THREE.SRGBColorSpace; texture.flipY = false; texture.anisotropy = renderer.capabilities.getMaxAnisotropy(); textures.add(texture);
    return [key, texture] as const;
  }));
  Promise.all([loader.loadAsync(modelUrl), maps]).then(([gltf, loaded]) => {
    if (disposed) return;
    const byName = new Map(loaded);
    gltf.scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const key = byName.has(object.name) ? object.name : object.parent?.name ?? "";
      (object.material as THREE.Material).dispose();
      object.material = new THREE.MeshBasicMaterial({ map: byName.get(key) ?? null, toneMapped: false, side: THREE.DoubleSide });
    });
    scene.add(gltf.scene);
    ready = true;
    window.clearTimeout(loadingTimeout);
    if (loading) loading.hidden = true;
    if (fallback) fallback.hidden = true;
    if (controls) controls.hidden = false;
    tick(performance.now() * .001);
    // Entrada: la cámara llega desde más atrás.
    fit(false);
    if (!still) { cameraPosition.add(new THREE.Vector3(-.5, .35, 1.4)); fit(true, 2.2); }
    resume();
  }).catch((error) => { window.clearTimeout(loadingTimeout); console.error("No se pudo cargar el escritorio 3D:", error); if (!disposed) fail(); });

  /* ---------- entrada del usuario ---------- */
  const hit = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    raycaster.setFromCamera(new THREE.Vector2((event.clientX - rect.left) / rect.width * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1), camera);
    return raycaster.intersectObjects(interactive)[0]?.object.userData.view as View | undefined;
  };
  let down: { x: number; y: number; id: number } | null = null;
  canvas.addEventListener("pointerdown", (event) => { down = { x: event.clientX, y: event.clientY, id: event.pointerId }; }, { signal });
  canvas.addEventListener("pointermove", (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    const target = hit(event), shown = Boolean(target && target !== view);
    canvas.style.cursor = shown ? "pointer" : "default";
    hovered = shown ? target : undefined;
    if (tip) {
      tip.hidden = !shown || event.pointerType === "touch";
      if (shown && target) { tip.textContent = labels[target]; tip.style.transform = `translate(${event.clientX - rect.left + 16}px, ${event.clientY - rect.top + 12}px)`; }
    }
  }, { signal });
  canvas.addEventListener("pointerleave", () => { pointer.set(0, 0); hovered = undefined; if (tip) tip.hidden = true; }, { signal });
  canvas.addEventListener("pointerup", (event) => {
    if (down && down.id === event.pointerId && Math.hypot(event.clientX - down.x, event.clientY - down.y) < 8) { const target = hit(event); if (target) setView(target); }
    down = null;
  }, { signal });
  canvas.addEventListener("pointercancel", () => { down = null; }, { signal });
  root.querySelectorAll<HTMLButtonElement>("[data-view]").forEach((button) => button.addEventListener("click", () => {
    const next = button.dataset.view;
    if (next === "desk" || next === "projects" || next === "about" || next === "contact") setView(next);
  }, { signal }));
  root.querySelector("[data-previous]")?.addEventListener("click", () => selectProject(projectIndex - 1), { signal });
  root.querySelector("[data-next]")?.addEventListener("click", () => selectProject(projectIndex + 1), { signal });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setView("desk");
    else if (view === "projects" && (event.key === "ArrowLeft" || event.key === "ArrowRight")) { event.preventDefault(); selectProject(projectIndex + (event.key === "ArrowRight" ? 1 : -1)); }
  }, { signal });
  document.addEventListener("visibilitychange", resume, { signal });
  canvas.addEventListener("webglcontextlost", (event) => { event.preventDefault(); lost = true; cancelAnimationFrame(frame); videos.forEach((video) => video.pause()); fail(); }, { signal });
  const sizes = new ResizeObserver(resize); sizes.observe(root);
  const intersection = new IntersectionObserver((entries) => { visible = entries[0]?.isIntersecting ?? false; resume(); }); intersection.observe(root);
  document.addEventListener("astro:before-swap", () => {
    disposed = true; window.clearTimeout(loadingTimeout); cancelAnimationFrame(frame); gsap.killTweensOf([cameraPosition, aim, lens.uniforms.blur]); abort.abort(); bloom.dispose(); lens.dispose(); output.dispose(); composer.dispose(); sizes.disconnect(); intersection.disconnect(); draco.dispose();
    videos.forEach((video) => { video.pause(); video.removeAttribute("src"); video.load(); });
    scene.traverse((object) => {
      if (object instanceof THREE.Sprite) { object.material.dispose(); return; }
      if (!(object instanceof THREE.Mesh || object instanceof THREE.Line || object instanceof THREE.Points)) return;
      object.geometry.dispose();
      (Array.isArray(object.material) ? object.material : [object.material]).forEach((item: THREE.Material) => item.dispose());
    });
    textures.forEach((texture) => texture.dispose()); renderer.dispose(); renderer.forceContextLoss();
    delete document.documentElement.dataset.tono; delete root.dataset.ready;
  }, { once: true, signal });
  resize(); selectProject(0);
};
const initDesk = () => {
  try {
    initDeskScene();
  } catch (error) {
    console.error("No se pudo iniciar el escritorio 3D:", error);
    const root = document.querySelector<HTMLElement>("[data-desk]");
    const loading = root?.querySelector<HTMLElement>("[data-loading]");
    const fallback = root?.querySelector<HTMLElement>("[data-fallback]");
    if (loading) loading.hidden = true;
    if (fallback) fallback.hidden = false;
  }
};
onAstroPageLoad(initDesk);
