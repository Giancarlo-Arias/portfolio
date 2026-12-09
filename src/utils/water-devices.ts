import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

/* Equipos hundidos: portátil con código, servidor con luces y asistentes de IA fuera de servicio.
   Todas las medidas están en píxeles CSS, igual que la cámara del acuario. */

const CODE: [string, string][][] = [
  [["const ", "#c792ea"], ["deploy ", "#82aaff"], ["= ", "#89ddff"], ["async ", "#c792ea"], ["() => {", "#d6deeb"]],
  [["  await ", "#c792ea"], ["build", "#82aaff"], ["();", "#d6deeb"]],
  [["  const ", "#c792ea"], ["res ", "#d6deeb"], ["= ", "#89ddff"], ["await ", "#c792ea"], ["fetch", "#82aaff"], ["(", "#d6deeb"], ["'/api'", "#c3e88d"], [");", "#d6deeb"]],
  [["  if ", "#c792ea"], ["(!res.ok) ", "#d6deeb"], ["throw ", "#c792ea"], ["404;", "#f78c6c"]],
  [["  return ", "#c792ea"], ["rag.", "#d6deeb"], ["query", "#82aaff"], ["(prompt);", "#d6deeb"]],
  [["};", "#d6deeb"]],
  [["// TODO: no desplegar en viernes", "#637777"]],
];

export const createDevices = (icons: { claude: string; codex: string }, onReady: () => void) => {
  const geometries: THREE.BufferGeometry[] = [], materials: THREE.Material[] = [], textures: THREE.Texture[] = [];
  const canvasTexture = (w: number, h: number) => {
    const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext("2d")!;
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8; textures.push(texture);
    return { ctx, texture };
  };
  const standard = (color: THREE.ColorRepresentation, roughness: number, metalness: number) => {
    const material = new THREE.MeshStandardMaterial({ color, roughness, metalness }); materials.push(material); return material;
  };
  const basic = (options: THREE.MeshBasicMaterialParameters) => {
    const material = new THREE.MeshBasicMaterial({ toneMapped: false, ...options }); materials.push(material); return material;
  };
  const add = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) => {
    geometries.push(geometry); const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); parent.add(mesh); return mesh;
  };
  const slab = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 4, r);

  /* ---------- portátil delgado ---------- */
  const laptop = new THREE.Group();
  const pose = new THREE.Group(); pose.rotation.set(.2, .3, -.05); laptop.add(pose);
  const aluminium = standard(0xb9c2cf, .28, .85), dark = standard(0x11151d, .5, .4);
  add(pose, slab(168, 8, 110, 3.5), aluminium, 0, 4, 0);
  add(pose, slab(142, 1.2, 56, .5), dark, 0, 8.4, -12);
  add(pose, slab(48, 1.2, 28, .5), standard(0x8d98a8, .35, .8), 0, 8.4, 34);
  for (let row = 0; row < 4; row++) for (let key = 0; key < 12; key++) add(pose, slab(9.4, 1.6, 9.4, .7), standard(0x242b37, .55, .3), -60.5 + key * 11, 9.2, -33 + row * 12.4);
  const lid = new THREE.Group(); lid.position.set(0, 8, -55); lid.rotation.x = -.16; pose.add(lid);
  add(lid, slab(168, 108, 5, 2.4), aluminium, 0, 54, -2);
  const screen = canvasTexture(640, 400);
  add(lid, new THREE.PlaneGeometry(160, 100), basic({ map: screen.texture }), 0, 54, .8);
  const glowLight = new THREE.PointLight(0x6fa8ff, 9000, 260, 2); glowLight.position.set(0, 60, 40); laptop.add(glowLight);
  const total = CODE.reduce((sum, line) => sum + line.reduce((n, [text]) => n + text.length, 0), 0);
  let typed = -1;
  const type = (count: number) => {
    const { ctx, texture } = screen;
    ctx.fillStyle = "#0b1021"; ctx.fillRect(0, 0, 640, 400);
    ctx.fillStyle = "#151c33"; ctx.fillRect(0, 0, 640, 40);
    ["#ff5f57", "#febc2e", "#28c840"].forEach((color, i) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(22 + i * 22, 20, 7, 0, Math.PI * 2); ctx.fill(); });
    ctx.fillStyle = "#9fb0d0"; ctx.font = "18px ui-monospace, Consolas, monospace"; ctx.fillText("deploy.ts", 100, 26);
    ctx.font = "22px ui-monospace, Consolas, monospace";
    let left = count;
    CODE.forEach((line, row) => {
      const y = 82 + row * 44; let x = 54;
      ctx.fillStyle = "#4b5875"; ctx.fillText(String(row + 1), 18, y);
      line.forEach(([text, color]) => {
        const part = text.slice(0, Math.max(0, left));
        if (part) { ctx.fillStyle = color; ctx.fillText(part, x, y); x += ctx.measureText(part).width; if (left <= text.length) ctx.fillRect(x + 2, y - 19, 10, 23); }
        left -= text.length;
      });
    });
    texture.needsUpdate = true;
  };

  /* ---------- torre de servidores ---------- */
  const server = new THREE.Group();
  const rack = new THREE.Group(); rack.rotation.set(.12, -.38, .06); server.add(rack);
  add(rack, slab(104, 190, 70, 6), standard(0x1b222e, .35, .75), 0, 95, 0);
  const front = canvasTexture(256, 160);
  {
    const { ctx } = front;
    ctx.fillStyle = "#10151f"; ctx.fillRect(0, 0, 256, 160);
    for (let x = 14; x < 170; x += 11) for (let y = 22; y < 140; y += 11) { ctx.fillStyle = "#05070c"; ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = "#2b3546"; ctx.fillRect(182, 18, 62, 124);
    ctx.fillStyle = "#8793a8"; for (let y = 30; y < 130; y += 18) ctx.fillRect(192, y, 42, 5);
  }
  const unitMaterial = standard(0x394354, .3, .85), faceMaterial = basic({ map: front.texture, color: 0xaab4c4 });
  const leds: { material: THREE.MeshBasicMaterial; phase: number; color: string }[] = [];
  for (let i = 0; i < 5; i++) {
    const y = 24 + i * 35;
    add(rack, slab(94, 31, 6, 1.6), unitMaterial, 0, y, 35);
    add(rack, new THREE.PlaneGeometry(88, 26), faceMaterial, 0, y, 38.4);
    for (let k = 0; k < 3; k++) {
      const color = i === 2 ? "#ff4d5e" : k === 2 ? "#ffc14d" : "#46f2a0";
      const material = basic({ color }); leds.push({ material, phase: i * 3 + k * 7, color });
      add(rack, new THREE.CircleGeometry(2.1, 10), material, 18 + k * 7, y + 7, 38.9);
    }
  }
  const base = new THREE.Color();

  /* ---------- asistentes de IA sin servicio ---------- */
  const signs = ([["Claude", icons.claude], ["Codex", icons.codex]] as const).map(([name, url]) => {
    const group = new THREE.Group();
    const face = canvasTexture(420, 150);
    const paint = (icon?: HTMLImageElement) => {
      const { ctx, texture } = face;
      ctx.clearRect(0, 0, 420, 150);
      ctx.fillStyle = "rgba(8,26,40,.9)"; ctx.beginPath(); ctx.roundRect(3, 3, 414, 144, 28); ctx.fill();
      ctx.strokeStyle = "rgba(170,230,240,.45)"; ctx.lineWidth = 3; ctx.stroke();
      if (icon) ctx.drawImage(icon, 24, 27, 96, 96);
      ctx.fillStyle = "#f2f9ff"; ctx.font = "800 46px system-ui, sans-serif"; ctx.fillText(name, 142, 68);
      ctx.fillStyle = "#ff6a74"; ctx.beginPath(); ctx.arc(151, 103, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffb3b8"; ctx.font = "600 23px ui-monospace, Consolas, monospace"; ctx.fillText("503 · sin servicio", 168, 112);
      texture.needsUpdate = true;
    };
    paint();
    const image = new Image();
    image.onload = () => { paint(image); onReady(); };
    image.src = url;
    add(group, new THREE.PlaneGeometry(154, 55), basic({ map: face.texture, transparent: true }), 0, 0, 0);
    return group;
  });

  const animate = (time: number) => {
    const step = Math.floor(time * 18) % (total + 50);
    const count = time === 0 ? total : Math.min(total, step);
    if (count !== typed) { typed = count; type(count); }
    leds.forEach(({ material, phase, color }) => material.color.copy(base.set(color)).multiplyScalar(Math.sin(time * 6 + phase * 2.7) * Math.sin(time * 2.3 + phase) > -.15 ? 1 : .2));
  };
  animate(0);

  return {
    laptop, server, signs, animate,
    dispose: () => { geometries.forEach((g) => g.dispose()); materials.forEach((m) => m.dispose()); textures.forEach((t) => t.dispose()); },
  };
};
