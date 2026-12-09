import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import duckUrl from "../assets/sea/rubber_duck_toy.glb?url";
import shellUrl from "../assets/sea/lambis_shell.glb?url";
import rocksUrl from "../assets/sea/rock_moss_set_01.glb?url";
import chestUrl from "../assets/sea/treasure_chest.glb?url";
import sandUrl from "../assets/sea/arena.jpg?url";
import sandNormalUrl from "../assets/sea/arena-normal.jpg?url";
import claudeUrl from "../assets/icons/claude.svg?url";
import codexUrl from "../assets/icons/codex.svg?url";
import { createDevices } from "./water-devices";
import { onAstroPageLoad, prefersReducedMotion } from "./animation";
import { createFish, createKelp, createKelpMaterials, SPECIES, type Fish, type Kelp } from "./water-life";

type Floater = { mesh: THREE.Group; x: number; y: number; vx: number; vy: number; angle: number; spin: number; radius: number; wet: boolean; turn: number };
type Swimmer = { group: THREE.Group; x: number; depth: number; speed: number; phase: number; flee: number; lift: number; fish?: Fish };

const COUNT = 240;

const vertexShader = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position, 1.); }`;

/* Compone el acuario: fondo de agua, objetos refractados bajo la línea y objetos nítidos encima. */
const fragmentShader = `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D image; uniform sampler2D waves; uniform vec2 resolution; uniform float level; uniform float clock; uniform float ratio;
  float h(float x){ return level + texture2D(waves, vec2(clamp(x, 0., 1.) * ${(COUNT - 1) / COUNT} + ${0.5 / COUNT}, .5)).r; }
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  float caustics(vec2 p, float t){
    vec2 i = p; float c = 0.;
    for (int n = 0; n < 4; n++) {
      float s = t * (1. - 3.5 / float(n + 1));
      i = p + vec2(cos(s - i.x) + sin(s + i.y), sin(s - i.y) + cos(s + i.x));
      c += 1. / length(vec2(p.x / (sin(i.x + s) / .005), p.y / (cos(i.y + s) / .005)));
    }
    c = 1.17 - pow(c / 4., 1.4);
    return clamp(pow(abs(c), 8.), 0., 1.);
  }
  vec3 srgb(vec3 c){ return pow(max(c, 0.), vec3(1. / 2.2)); }
  void main(){
    float surface = h(vUv.x);
    float px = ratio / resolution.y;
    float d = surface - vUv.y;
    float slope = (h(vUv.x + .004) - h(vUv.x - .004)) / .008;
    vec2 css = vUv * resolution / ratio;
    if (d <= 0.) {
      vec4 o = texture2D(image, vUv);
      vec3 color = o.a > 0. ? srgb(o.rgb / o.a) * o.a : vec3(0.);
      // Lámina superior: da la sensación de ver la superficie desde un poco arriba.
      float up = -d / px;
      float strip = (1. - smoothstep(2., 22. + 10. * noise(vec2(css.x * .012, clock * .5)), up));
      float glint = pow(noise(vec2(css.x * .045 - clock * 1.4, up * .35 + clock)), 7.) * strip * 2.2;
      float veil = strip * .22 + glint;
      float line = 1. - smoothstep(.6, 1.9, up);
      vec3 water = mix(vec3(.28, .72, .78), vec3(.93, 1., 1.), line);
      float a = clamp(max(veil, line * .95), 0., 1.);
      gl_FragColor = vec4(color * (1. - a) + water * a, o.a * (1. - a) + a);
      return;
    }
    float depth = clamp(d / max(level, .01), 0., 1.);
    vec2 wobble = vec2(noise(vec2(css.x * .018, css.y * .03 - clock * .9)) - .5, noise(vec2(css.x * .025 + clock * .7, css.y * .018)) - .5);
    vec2 uv = vUv + wobble * vec2(.007, .006) + vec2(slope * .012, 0.) * (1. - depth);
    vec3 water = mix(vec3(.045, .33, .39), vec3(.012, .13, .19), smoothstep(0., .45, depth));
    water = mix(water, vec3(.004, .045, .085), smoothstep(.45, 1., depth));
    float shaft = noise(vec2(css.x * .011 + css.y * .0045 + sin(clock * .15) * 2., clock * .12)) * noise(vec2(css.x * .027 + css.y * .011 - clock * .2, 3.));
    water += vec3(.16, .5, .52) * pow(shaft, 1.6) * (1. - depth) * .85;
    vec4 o = texture2D(image, clamp(uv, 0., 1.));
    vec3 object = o.a > 0. ? srgb(o.rgb / o.a) : vec3(0.);
    object = mix(object * vec3(.74, .95, .98), water, depth * .2);
    vec3 color = mix(water, object, o.a);
    // Cáusticas: fuertes sobre el fondo de arena y suaves cerca de la superficie.
    float floorLight = smoothstep(.62, .97, depth);
    float c = caustics(css * .013 + vec2(0., -css.y * .01 * floorLight), clock * .42 + 23.);
    color += vec3(.55, .95, .9) * c * (floorLight * .3 * (o.a * .8 + .2) + (1. - smoothstep(0., .3, depth)) * .09 + o.a * .07);
    float edge = d / px;
    color = mix(color, vec3(.93, 1., 1.), 1. - smoothstep(.7, 1.9, edge));
    color += vec3(.3, .85, .86) * exp(-edge / 11.) * .55;
    color += vec3(.12, .4, .42) * exp(-edge / 55.) * (.35 + .65 * noise(vec2(css.x * .02 + clock, clock * .3)));
    gl_FragColor = vec4(color, 1.);
  }`;

/** Construye un acuario procedural de objetos de software que comparte su superficie con la simulación. */
const initWater = () => {
  const root = document.querySelector<HTMLElement>("[data-water]");
  const canvas = root?.querySelector<HTMLCanvasElement>("canvas");
  if (!root || !canvas || root.dataset.ready) return;
  root.dataset.ready = "true";
  document.documentElement.dataset.tono = "oscuro";
  const route = root.querySelector<HTMLElement>("[data-route]");
  if (route) route.textContent = location.pathname;
  const abort = new AbortController(), { signal } = abort;
  const still = prefersReducedMotion();
  let renderer: THREE.WebGLRenderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "high-performance" }); }
  catch {
    document.addEventListener("astro:before-swap", () => { abort.abort(); delete document.documentElement.dataset.tono; delete root.dataset.ready; }, { once: true, signal });
    return;
  }
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 3000);
  camera.position.z = 1200;
  scene.add(new THREE.HemisphereLight(0xdff6ff, 0x0b2430, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 2); sun.position.set(-350, 600, 420); scene.add(sun);
  const rim = new THREE.DirectionalLight(0x6fd8ff, 1.6); rim.position.set(500, 80, 200); scene.add(rim);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room);
  scene.environment = environment.texture;
  scene.environmentIntensity = .45;

  const target = new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType });
  const offsets = new Float32Array(COUNT), speeds = new Float32Array(COUNT);
  const heights = new Uint16Array(COUNT * 4);
  const heightTexture = new THREE.DataTexture(heights, COUNT, 1, THREE.RGBAFormat, THREE.HalfFloatType);
  heightTexture.minFilter = heightTexture.magFilter = THREE.LinearFilter;
  const uniforms = { image: { value: target.texture }, waves: { value: heightTexture }, resolution: { value: new THREE.Vector2(1, 1) }, level: { value: .45 }, clock: { value: 0 }, ratio: { value: 1 } };
  const composite = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending }));
  composite.add(quad);
  const screenCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  /* ---------- piezas reutilizables ---------- */
  const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>(), textures = new Set<THREE.Texture>();
  const mat = (color: THREE.ColorRepresentation, roughness = .45, metalness = 0, emissive?: THREE.ColorRepresentation) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    if (emissive) { m.emissive.set(emissive); m.emissiveIntensity = 1.4; }
    materials.add(m); return m;
  };
  const mesh = (geometry: THREE.BufferGeometry, material: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0) => {
    geometries.add(geometry); const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); return m;
  };
  const ball = new THREE.SphereGeometry(1, 28, 18), cube = new THREE.BoxGeometry(1, 1, 1);
  geometries.add(ball); geometries.add(cube);
  const sphere = (material: THREE.Material, x: number, y: number, z: number, sx: number, sy = sx, sz = sx) => { const m = mesh(ball, material, x, y, z); m.scale.set(sx, sy, sz); return m; };
  const box = (material: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number) => { const m = mesh(cube, material, x, y, z); m.scale.set(w, h, d); return m; };
  const tube = (points: [number, number, number][], radius: number, material: THREE.Material) =>
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), 24, radius, 8, false), material);

  const face = new THREE.MeshPhysicalMaterial({ color: 0xdbe9f2, roughness: .16, clearcoat: 1, clearcoatRoughness: .06 });
  const sideMaterial = new THREE.MeshPhysicalMaterial({ color: 0x9fd4e6, roughness: .12, metalness: .15, clearcoat: 1, emissive: 0x0c3644 });
  materials.add(face); materials.add(sideMaterial);
  const yellow = mat(0xffcc14, .22);

  /* ---------- dígitos ---------- */
  const digitShape = (char: string) => {
    const s = new THREE.Shape();
    if (char === "0") {
      s.absellipse(0, 0, .37, .52, 0, Math.PI * 2, false, 0);
      const hole = new THREE.Path(); hole.absellipse(0, 0, .145, .27, 0, Math.PI * 2, true, 0); s.holes.push(hole);
    } else if (char === "4") {
      s.moveTo(.0, .5); s.lineTo(.3, .5); s.lineTo(.3, -.08); s.lineTo(.44, -.08); s.lineTo(.44, -.28); s.lineTo(.3, -.28); s.lineTo(.3, -.5); s.lineTo(.07, -.5); s.lineTo(.07, -.28); s.lineTo(-.42, -.28); s.lineTo(-.42, -.1); s.closePath();
      const hole = new THREE.Path(); hole.moveTo(.07, .17); hole.lineTo(-.16, -.09); hole.lineTo(.07, -.09); hole.closePath(); s.holes.push(hole);
    } else {
      s.moveTo(-.34, .5); s.lineTo(.36, .5); s.lineTo(.36, .29); s.lineTo(-.11, .29); s.lineTo(-.13, .12); s.bezierCurveTo(.2, .22, .41, .04, .4, -.2); s.bezierCurveTo(.39, -.48, .11, -.55, -.14, -.48); s.lineTo(-.36, -.4); s.lineTo(-.28, -.19); s.bezierCurveTo(-.09, -.3, .16, -.33, .17, -.17); s.bezierCurveTo(.17, -.01, -.03, .03, -.33, -.08); s.closePath();
    }
    return s;
  };
  const floaters: Floater[] = [...(root.dataset.water ?? "404")].map((char, i) => {
    const geometry = new THREE.ExtrudeGeometry(digitShape(char), { depth: .24, bevelEnabled: true, bevelThickness: .055, bevelSize: .038, bevelSegments: 8, curveSegments: 40 });
    geometry.translate(0, 0, -.12);
    const inner = mesh(geometry, [face, sideMaterial]);
    inner.rotation.set(.16, [.34, -.26, -.36][i] ?? 0, 0);
    const group = new THREE.Group(); group.add(inner); scene.add(group);
    return { mesh: group, x: 0, y: 0, vx: 0, vy: 0, angle: 0, spin: 0, radius: 1, wet: true, turn: 0 };
  });
  const DIGITS = floaters.length;

  // Pato de depuración: el modelo llega al cargar los recursos.
  const duckHolder = new THREE.Group(); scene.add(duckHolder);
  floaters.push({ mesh: duckHolder, x: 0, y: 0, vx: 0, vy: 0, angle: 0, spin: 0, radius: 34, wet: true, turn: 0 });

  /* ---------- modelos CC0 ---------- */
  const draco = new DRACOLoader(); draco.setDecoderPath("/draco/");
  const loader = new GLTFLoader(); loader.setDRACOLoader(draco);
  const models = new Map<string, THREE.Group>();
  const textureLoader = new THREE.TextureLoader();
  const sandMap = textureLoader.load(sandUrl, () => { if (still) draw(); }), sandNormal = textureLoader.load(sandNormalUrl);
  for (const map of [sandMap, sandNormal]) { map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 8; textures.add(map); }
  sandMap.colorSpace = THREE.SRGBColorSpace;

  /* ---------- burbujas ---------- */
  const bubbleCount = still ? 30 : 70;
  const bubbleCanvas = document.createElement("canvas"); bubbleCanvas.width = bubbleCanvas.height = 64;
  const bubbleContext = bubbleCanvas.getContext("2d");
  if (bubbleContext) {
    bubbleContext.strokeStyle = "rgba(215,250,255,.95)"; bubbleContext.lineWidth = 4; bubbleContext.beginPath(); bubbleContext.arc(32, 32, 26, 0, Math.PI * 2); bubbleContext.stroke();
    bubbleContext.fillStyle = "rgba(200,245,255,.14)"; bubbleContext.fill();
    bubbleContext.fillStyle = "#fff"; bubbleContext.beginPath(); bubbleContext.arc(23, 22, 6, 0, Math.PI * 2); bubbleContext.fill();
  }
  const bubbleMap = new THREE.CanvasTexture(bubbleCanvas); textures.add(bubbleMap);
  const bubbles = Array.from({ length: bubbleCount }, (_, i) => {
    const material = new THREE.SpriteMaterial({ map: bubbleMap, transparent: true, depthWrite: false, opacity: .55 }); materials.add(material);
    const sprite = new THREE.Sprite(material); scene.add(sprite);
    return { sprite, x: (i * .61803) % 1, y: (i * .37) % 1, size: 3 + (i % 7) * 1.5 };
  });

  /* ---------- fondo marino ---------- */
  const world = new THREE.Group(); scene.add(world);
  let swimmers: Swimmer[] = [], cables: { group: THREE.Group; phase: number }[] = [];
  let width = 1, height = 1, level = 1, unit = 1, time = 0, frame = 0, last = 0, held: Floater | null = null;
  const pointer = { x: -999, y: -999, dx: 0, dy: 0 };
  // Estela de burbujas que deja el puntero al moverse bajo el agua.
  const trail = Array.from({ length: 36 }, () => {
    const material = new THREE.SpriteMaterial({ map: bubbleMap, transparent: true, depthWrite: false, opacity: 0 }); materials.add(material);
    const sprite = new THREE.Sprite(material); scene.add(sprite);
    return { sprite, x: 0, y: 0, vx: 0, vy: 0, life: 0, size: 0, drop: false };
  });
  let nextBubble = 0;
  const link = root.querySelector<HTMLElement>("[data-float]"), card = root.querySelector<HTMLElement>("[data-card]");
  const sandY = (x: number) => height - 46 * unit - Math.sin(x * .006) * 10 * unit - Math.sin(x * .017 + 2) * 5 * unit;
  const place = (object: THREE.Object3D, x: number, y: number, z = 0) => object.position.set(x - width / 2, height / 2 - y, z);

  const kelpMaterials = createKelpMaterials();
  kelpMaterials.forEach((material) => { materials.add(material); if (material.map) textures.add(material.map); });
  let fishes: Fish[] = [], kelps: Kelp[] = [];
  const cursorShape = new THREE.Shape();
  cursorShape.moveTo(-8, 12); cursorShape.lineTo(-8, -11); cursorShape.lineTo(-2.5, -5.5); cursorShape.lineTo(1.5, -14); cursorShape.lineTo(6, -12); cursorShape.lineTo(2, -4); cursorShape.lineTo(10, -4); cursorShape.closePath();

  const devices = createDevices({ claude: claudeUrl, codex: codexUrl }, () => { if (still) draw(); });
  const clearWorld = () => {
    fishes.forEach((fish) => fish.dispose());
    world.children.slice().forEach((child) => world.remove(child));
    const owned = new Set([ball, cube]);
    geometries.forEach((geometry) => { if (geometry.userData.world && !owned.has(geometry as THREE.SphereGeometry)) { geometry.dispose(); geometries.delete(geometry); } });
    fishes = []; kelps = []; swimmers = []; cables = [];
  };

  /* Coloca una copia de un modelo cargado: size = lado mayor en píxeles. */
  const prop = (key: string, x: number, size: number, rotation: [number, number, number], sink = 6, z = -30) => {
    const source = models.get(key);
    if (!source) return;
    const copy = source.clone(true); copy.scale.multiplyScalar(size);
    const holder = new THREE.Group(); holder.add(copy); holder.rotation.set(...rotation);
    place(holder, x, sandY(x) + sink * unit, z); world.add(holder);
  };

  const addWorld = () => {
    clearWorld();
    const narrow = width < 700;
    // Lecho de arena fotografiada, inclinado para que se vea la superficie.
    const bed = new THREE.PlaneGeometry(width * 1.15, 1, 90, 14);
    const p = bed.attributes.position, uv = bed.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + width / 2, near = .5 - p.getY(i);
      const back = sandY(x) - 26 * unit, y = back + (height + 30 - back) * near;
      const bump = Math.sin(x * .031 + near * 9) * 3 + Math.sin(x * .09 + near * 23) * 1.4;
      p.setXYZ(i, x - width / 2, height / 2 - y + bump * unit, -200 + near * 190);
      uv.setXY(i, x / (260 * unit), near * 1.1);
    }
    bed.computeVertexNormals(); bed.userData.world = true; geometries.add(bed);
    const sand = new THREE.MeshStandardMaterial({ map: sandMap, normalMap: sandNormal, normalScale: new THREE.Vector2(1.4, 1.4), roughness: .95, color: 0xd9d2bd });
    materials.add(sand); world.add(new THREE.Mesh(bed, sand));

    prop("rocks", width * .03, 260 * unit, [.34, .4, 0], 14, -90);
    prop("rocks", width * .97, 300 * unit, [.34, 2.6, 0], 18, -100);
    if (!narrow) { prop("rocks", width * .47, 150 * unit, [.4, 4.1, 0], 12, -130); prop("rocks", width * .57, 190 * unit, [.42, 1.2, 0], 20, -20); }
    const laptopX = width * (narrow ? .26 : .25), serverX = width * (narrow ? .8 : .785);
    place(devices.laptop, laptopX, sandY(laptopX) + 4, 10); devices.laptop.scale.setScalar(unit * (narrow ? 1 : 1.18)); world.add(devices.laptop);
    place(devices.server, serverX, sandY(serverX) + 8, -35); devices.server.scale.setScalar(unit * (narrow ? .8 : 1.05)); world.add(devices.server);
    devices.signs.forEach((sign, i) => { sign.scale.setScalar(unit * (narrow ? 1.15 : 1)); world.add(sign); });
    prop("chest", width * (narrow ? .94 : .9), 140 * unit, [.22, -.45, .05], 12, -40);
    prop("shell", width * (narrow ? .55 : .66), 100 * unit, [.7, -.3, .1], 16, 20);

    // Algas: grupos de cintas que se mecen.
    (narrow ? [.05, .93] : [.03, .12, .36, .77, .945]).forEach((at, g) => {
      for (let i = 0; i < 5; i++) {
        const x = at * width + (i - 2) * 19 * unit, length = (height - level) * (.2 + ((g * 3 + i * 5) % 7) * .062);
        const kelp = createKelp(kelpMaterials[(g + i) % 3], length, (15 + (i % 3) * 6) * unit, g * 1.7 + i * 1.3);
        kelp.mesh.geometry.userData.world = true; geometries.add(kelp.mesh.geometry);
        place(kelp.mesh, x, sandY(x) + 4, -75 + i * 9); world.add(kelp.mesh); kelps.push(kelp);
      }
    });
    // Cables de red entre las algas, con su conector RJ45.
    const wire = [mat(0x2f6fb4, .32), mat(0xd9a520, .32)], clear = mat(0xbfe9ef, .08, .2);
    (narrow ? [.16] : [.185, .72]).forEach((at, g) => {
      const x = at * width, length = (height - level) * .46, sway = 18 * unit;
      const group = new THREE.Group(); place(group, x, sandY(x) + 6, -45);
      const cable = tube([[0, 0, 0], [sway, length * .35, 6], [-sway, length * .68, -4], [sway * .5, length, 0]], 3.2 * unit, wire[g % 2]);
      cable.geometry.userData.world = true;
      group.add(cable, box(clear, sway * .5, length + 8 * unit, 0, 13 * unit, 18 * unit, 9 * unit), box(yellow, sway * .5, length + 13 * unit, 5 * unit, 9 * unit, 4 * unit, 1));
      world.add(group); cables.push({ group, phase: g * 2 });
    });
    SPECIES.slice(0, narrow ? 4 : SPECIES.length).forEach((species, i) => {
      const fish = createFish(species);
      fish.group.scale.setScalar((.82 + (i % 3) * .17) * unit); world.add(fish.group); fishes.push(fish);
      swimmers.push({ group: fish.group, fish, x: ((i * .383) % 1) * width, depth: .2 + ((i * 5) % 7) * .083, speed: (18 + (i % 4) * 9) * (i % 3 === 0 ? -1 : 1), phase: i * 1.9, flee: 0, lift: 0 });
    });
    const glassy = new THREE.MeshPhysicalMaterial({ color: 0xe8fbff, roughness: .08, metalness: .35, clearcoat: 1 }); materials.add(glassy);
    for (let i = 0; i < (narrow ? 7 : 16); i++) {
      const group = new THREE.Group();
      const geometry = new THREE.ExtrudeGeometry(cursorShape, { depth: 3, bevelEnabled: true, bevelSize: 1.2, bevelThickness: 1.2, bevelSegments: 3 });
      geometry.userData.world = true;
      const arrow = mesh(geometry, glassy); arrow.rotation.z = -.82; group.add(arrow);
      group.scale.setScalar(unit * (.45 + (i % 4) * .09)); world.add(group);
      swimmers.push({ group, x: width * .62 + ((i * 47) % 200) * unit, depth: .22 + ((i * 3) % 7) * .033, speed: 26 + (i % 3) * 2, phase: i * .6, flee: 0, lift: 0 });
    }
  };

  const loadModels = Promise.all(Object.entries({ duck: duckUrl, shell: shellUrl, rocks: rocksUrl, chest: chestUrl })
    .map(async ([key, url]) => {
      const gltf = await loader.loadAsync(url);
      gltf.scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        geometries.add(object.geometry);
        const material = object.material as THREE.MeshStandardMaterial;
        materials.add(material);
        for (const map of [material.map, material.normalMap, material.roughnessMap]) if (map) textures.add(map);
      });
      models.set(key, gltf.scene);
    }));

  /* ---------- simulación ---------- */
  const wave = (x: number) => {
    const i = Math.max(0, Math.min(COUNT - 1, Math.round(x / width * (COUNT - 1))));
    return level + offsets[i] + Math.sin(x * .011 + time * 1.7) * 3.2 + Math.sin(x * .029 - time * 2.3) * 1.4;
  };
  const splash = (x: number, force: number) => {
    const center = Math.round(x / width * (COUNT - 1));
    for (let j = -9; j <= 9; j++) { const i = center + j; if (i >= 0 && i < COUNT) speeds[i] += force * (1 - Math.abs(j) / 10); }
  };
  const slosh = (force: number) => { for (let i = 0; i < COUNT; i++) speeds[i] += Math.cos(i / (COUNT - 1) * Math.PI) * force; };

  const home = (i: number, size: number) => ({ x: i === DIGITS ? width * (width < 700 ? .86 : .09) : width / 2 + (i - 1) * size * (width < 700 ? 1.04 : 1.22), y: level });

  const resize = () => {
    width = root.clientWidth; height = root.clientHeight;
    unit = Math.max(.55, Math.min(1.25, Math.min(width / 1200, height / 700) + .12));
    const copy = root.querySelector<HTMLElement>(".copy");
    const textBottom = copy ? copy.offsetTop + copy.offsetHeight : height * .35;
    const size = Math.min(height * .3, width * .24, 270);
    // La superficie baja lo necesario para que los números no tapen el texto.
    level = Math.min(height * .7, Math.max(height * .54, textBottom + size * .6));
    const ratio = Math.min(window.devicePixelRatio || 1, width < 700 ? 1.6 : 2);
    renderer.setPixelRatio(ratio); renderer.setSize(width, height, false);
    target.setSize(Math.round(width * ratio), Math.round(height * ratio));
    uniforms.resolution.value.set(width * ratio, height * ratio); uniforms.ratio.value = ratio; uniforms.level.value = 1 - level / height;
    camera.left = -width / 2; camera.right = width / 2; camera.top = height / 2; camera.bottom = -height / 2; camera.updateProjectionMatrix();
    floaters.forEach((body, i) => {
      const at = home(i, size); body.x = at.x; body.y = at.y; body.vx = body.vy = 0;
      if (i < DIGITS) { body.radius = size * .44; body.mesh.scale.setScalar(size); } else { body.radius = 34 * unit; body.mesh.scale.setScalar(unit * 1.15); }
    });
    addWorld();
  };

  const update = (dt: number) => {
    const scale = dt * 60;
    floaters.forEach((body, i) => {
      if (body === held) { body.vx = (pointer.x - body.x) * .6; body.vy = (pointer.y - body.y) * .6; body.x = pointer.x; body.y = pointer.y; }
      else {
        const surface = wave(body.x), submerged = Math.max(0, Math.min(1, (body.y - surface) / (body.radius * 1.7) + .5));
        body.vy += (.46 - submerged * .92) * scale;
        body.vx *= Math.pow(.992 - submerged * .02, scale); body.vy *= Math.pow(.996 - submerged * .05, scale);
        // Una corriente suave devuelve cada número a su sitio para que "404" se siga leyendo.
        const rest = home(i, i < DIGITS ? body.radius / .44 : 0);
        body.vx += (rest.x - body.x) * .00045 * submerged * scale;
        body.x += body.vx * scale; body.y += body.vy * scale;
        if (!body.wet && body.y >= surface && body.vy > 2) splash(body.x, Math.min(14, body.vy * 1.1));
        body.wet = body.y >= surface;
        const slope = Math.atan2(wave(body.x + body.radius) - wave(body.x - body.radius), body.radius * 2);
        const lean = i < DIGITS ? [-.12, .07, .1][i] ?? 0 : 0;
        body.spin += (slope + lean - body.angle) * .006 * scale; body.spin *= Math.pow(.94, scale); body.angle += body.spin * scale;
        if (body.x < body.radius || body.x > width - body.radius) { body.x = Math.max(body.radius, Math.min(width - body.radius, body.x)); body.vx *= -.5; }
        if (body.y > height - body.radius * 1.4) { body.y = height - body.radius * 1.4; body.vy *= -.35; }
      }
    });
    for (let i = 0; i < floaters.length; i++) for (let j = i + 1; j < floaters.length; j++) {
      const a = floaters[i], b = floaters[j], dx = b.x - a.x, dy = b.y - a.y, distance = Math.hypot(dx, dy) || 1, overlap = (a.radius + b.radius) * .9 - distance;
      if (overlap <= 0) continue;
      const push = overlap * .016 * scale;
      if (a !== held) { a.vx -= dx / distance * push; a.vy -= dy / distance * push; }
      if (b !== held) { b.vx += dx / distance * push; b.vy += dy / distance * push; }
    }
    for (let i = 0; i < COUNT; i++) speeds[i] += (-.012 * offsets[i] - .028 * speeds[i]) * scale;
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < COUNT; i++) {
      if (i > 0) speeds[i] += (offsets[i - 1] - offsets[i]) * .11 * scale;
      if (i < COUNT - 1) speeds[i] += (offsets[i + 1] - offsets[i]) * .11 * scale;
    }
    for (let i = 0; i < COUNT; i++) offsets[i] = Math.max(-90, Math.min(90, offsets[i] + speeds[i] * scale * .5));
    swimmers.forEach((item) => {
      const y = level + (height - level) * item.depth + item.lift;
      const dx = item.x - pointer.x, dy = y - pointer.y;
      const near = Math.max(0, 1 - Math.hypot(dx, dy) / 170);
      item.flee = Math.max(item.flee * Math.pow(.965, scale), near);
      item.lift = item.lift * Math.pow(.975, scale) + Math.sign(dy || 1) * near * 4 * scale;
      item.x += item.speed * (1 + item.flee * 6) * dt;
      if (item.x > width + 80) item.x = -80; if (item.x < -80) item.x = width + 80;
    });
    // Una corriente: mover el mouse empuja los números aunque no se agarren.
    floaters.forEach((body) => {
      if (body === held) return;
      const near = Math.max(0, 1 - Math.hypot(body.x - pointer.x, body.y - pointer.y) / (body.radius * 2));
      body.vx += pointer.dx * near * .03 * scale; body.vy += pointer.dy * near * .03 * scale;
    });
    trail.forEach((bubble) => {
      bubble.life -= dt;
      if (bubble.drop) { bubble.vy += 900 * dt; bubble.x += bubble.vx * dt; bubble.y += bubble.vy * dt; if (bubble.vy > 0 && bubble.y > wave(bubble.x)) bubble.life = 0; }
      else bubble.y -= 60 * dt;
    });
    bubbles.forEach((bubble) => { bubble.y -= (.02 + bubble.size * .004) * dt; if (bubble.y < 0) bubble.y = 1; });
    pointer.dx *= .8; pointer.dy *= .8;
  };

  const draw = () => {
    floaters.forEach((body) => { place(body.mesh, body.x, body.y, 60); body.mesh.rotation.z = -body.angle; });
    swimmers.forEach((item) => {
      const y = level + (height - level) * item.depth + item.lift + Math.sin(time * 1.3 + item.phase) * 8 * unit;
      place(item.group, item.x, y, item.fish ? 15 : 35);
      const turn = item.fish ? .22 * Math.sin(time * .7 + item.phase) : Math.sin(time * 5 + item.phase) * .18;
      item.group.rotation.set(0, item.speed < 0 ? Math.PI + turn : turn, Math.sin(time * 1.3 + item.phase) * .07);
      item.fish?.swim(time * (1 + Math.round(item.flee * 2) * .5), item.phase);
    });
    devices.animate(time);
    devices.signs.forEach((sign, i) => {
      const narrow = width < 700, x = width * (narrow ? [.27, .73] : [.37, .64])[i];
      const y = level + (height - level) * (narrow ? [.2, .66] : [.5, .4])[i] + Math.sin(time * .9 + i * 2) * 9 * unit;
      place(sign, x, y, 45); sign.rotation.z = Math.sin(time * .7 + i * 3) * .07;
    });
    cables.forEach((cable) => { cable.group.rotation.z = Math.sin(time * .9 + cable.phase) * .075; });
    kelps.forEach((kelp) => kelp.sway(time));
    trail.forEach((bubble) => {
      bubble.sprite.visible = bubble.life > 0 && (bubble.drop || bubble.y > wave(bubble.x));
      if (!bubble.sprite.visible) return;
      place(bubble.sprite, bubble.x + Math.sin(time * 6 + bubble.size) * 3, bubble.y, 90);
      bubble.sprite.scale.set(bubble.size, bubble.size, 1); bubble.sprite.material.opacity = Math.min(.8, bubble.life);
    });
    bubbles.forEach((bubble) => {
      const x = bubble.x * width + Math.sin(time * 2 + bubble.size * 3) * 5, y = wave(x) + 8 + bubble.y * (height - level);
      place(bubble.sprite, x, y, 20); bubble.sprite.scale.set(bubble.size * 2 * unit, bubble.size * 2 * unit, 1);
      bubble.sprite.visible = y < height - 30;
    });
    for (let i = 0; i < COUNT; i++) {
      const x = i / (COUNT - 1) * width;
      heights[i * 4] = THREE.DataUtils.toHalfFloat((level - wave(x)) / height);
    }
    heightTexture.needsUpdate = true; uniforms.clock.value = time;
    renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, camera);
    renderer.setRenderTarget(null); renderer.clear(); renderer.render(composite, screenCamera);
    root.dataset.webgl = "ready";
    const narrow = width < 700;
    if (link && !link.matches(":hover, :focus-visible")) {
      const x = narrow ? width * .5 : Math.min(width - 110, width / 2 + (floaters[0]?.radius ?? 90) * 4.55), y = narrow ? level + (height - level) * .44 : wave(x);
      const tilt = narrow ? Math.sin(time * 1.2) * 2 : Math.max(-8, Math.min(8, (wave(x + 30) - wave(x - 30)) * 1.1));
      link.style.left = `${x}px`; link.style.top = `${y - (narrow ? 0 : 6)}px`;
      link.style.transform = `translate(-50%, -50%) rotate(${tilt}deg)`;
    }
    if (card) card.style.transform = `translateY(${(wave(width * .12) - level) * .5 + Math.sin(time * 1.1) * 5}px) rotate(${-6 + Math.sin(time * .7) * 2}deg)`;
  };

  let screenX = window.screenX, screenY = window.screenY;
  const loop = (now: number) => {
    const dt = last ? Math.min((now - last) / 1000, .033) : 0; last = now; time += dt;
    // Sacudir la ventana del navegador mueve el agua.
    const dx = window.screenX - screenX, dy = window.screenY - screenY; screenX = window.screenX; screenY = window.screenY;
    if (Math.abs(dx) + Math.abs(dy) > 2) { slosh(Math.max(-9, Math.min(9, dx * .14))); splash(width * .5, Math.max(-14, Math.min(14, dy * .3))); floaters.forEach((b) => { b.vx -= dx * .04; b.vy -= dy * .04; }); }
    try {
      update(dt); draw(); frame = requestAnimationFrame(loop);
    } catch (error) {
      delete root.dataset.webgl;
      console.error("No se pudo dibujar el agua del 404:", error);
    }
  };
  const point = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect(), x = event.clientX - rect.left, y = event.clientY - rect.top;
    pointer.dx = x - pointer.x; pointer.dy = y - pointer.y; pointer.x = x; pointer.y = y;
  };
  const grabbable = () => floaters.find((body) => Math.hypot(body.x - pointer.x, body.y - pointer.y) < body.radius * 1.15) ?? null;
  if (!still) {
    const emit = (x: number, y: number, vx: number, vy: number, drop: boolean) => {
      const bubble = trail[nextBubble++ % trail.length];
      Object.assign(bubble, { x, y, vx, vy, drop, life: drop ? .9 : 1.1, size: drop ? 3 + Math.random() * 6 : 5 + Math.random() * 11 });
    };
    canvas.addEventListener("pointerdown", (event) => {
      point(event); pointer.dx = pointer.dy = 0; held = grabbable();
      if (held) { canvas.setPointerCapture(event.pointerId); canvas.style.cursor = "grabbing"; }
      else if (pointer.y > level - 40) splash(pointer.x, 16);
    }, { signal });
    canvas.addEventListener("pointermove", (event) => {
      const beforeX = pointer.x, beforeY = pointer.y;
      point(event);
      if (held || beforeX < 0) return;
      canvas.style.cursor = grabbable() ? "grab" : "default";
      const surface = wave(pointer.x), depth = pointer.y - surface, speed = Math.hypot(pointer.dx, pointer.dy);
      const crossed = (beforeY - wave(beforeX)) * depth < 0;
      // El puntero actúa como un dedo en el agua: arrastra la superficie que toca.
      if (Math.abs(depth) < 55 || crossed) {
        splash(pointer.x, Math.max(-8, Math.min(8, pointer.dy * .34 + (depth > 0 ? -1 : 1) * Math.min(3, Math.abs(pointer.dx) * .08))));
        if (crossed && Math.abs(pointer.dy) > 5) for (let i = 0; i < 9; i++) emit(pointer.x, surface - 2, (Math.random() - .5) * 220 + pointer.dx * 5, -120 - Math.random() * Math.min(300, speed * 14), true);
      } else if (depth > 0) splash(pointer.x, Math.max(-2.5, Math.min(2.5, pointer.dy * .09)));
      if (depth > 0 && speed > 3) emit(pointer.x + (Math.random() - .5) * 18, pointer.y + (Math.random() - .5) * 14, 0, 0, false);
    }, { signal });
    const release = () => { if (held) { held.vx = Math.max(-26, Math.min(26, held.vx)); held.vy = Math.max(-26, Math.min(26, held.vy)); } held = null; canvas.style.cursor = "default"; };
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) canvas.addEventListener(type, release, { signal });
    window.addEventListener("devicemotion", (event) => {
      const x = event.acceleration?.x ?? 0;
      if (Math.abs(x) > 11) slosh(Math.max(-8, Math.min(8, x * .4)));
    }, { signal });
    document.addEventListener("visibilitychange", () => { cancelAnimationFrame(frame); last = 0; if (!document.hidden) frame = requestAnimationFrame(loop); }, { signal });
  }
  canvas.addEventListener("webglcontextlost", (event) => { event.preventDefault(); cancelAnimationFrame(frame); delete root.dataset.webgl; }, { signal });
  loadModels.then(() => {
    if (signal.aborted) return;
    const duck = models.get("duck");
    if (duck) { duck.scale.multiplyScalar(66); duck.position.y -= 24; duck.rotation.y = .9; duckHolder.add(duck); }
    addWorld(); if (still) draw();
  }).catch(() => {});
  const observer = new ResizeObserver(() => { resize(); if (still) draw(); });
  observer.observe(root);
  resize();
  if (still) draw(); else frame = requestAnimationFrame(loop);
  document.addEventListener("astro:before-swap", () => {
    cancelAnimationFrame(frame); observer.disconnect(); abort.abort(); clearWorld(); devices.dispose(); draco.dispose();
    geometries.forEach((g) => g.dispose()); materials.forEach((m) => m.dispose()); textures.forEach((t) => t.dispose());
    quad.geometry.dispose(); quad.material.dispose(); heightTexture.dispose(); target.dispose(); environment.dispose(); room.dispose(); pmrem.dispose();
    renderer.dispose(); renderer.forceContextLoss();
    delete document.documentElement.dataset.tono; delete root.dataset.ready; delete root.dataset.webgl;
  }, { once: true, signal });
};
onAstroPageLoad(initWater);
