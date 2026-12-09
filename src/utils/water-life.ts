import * as THREE from "three";

/* Peces de código y algas del acuario: geometría propia, texturas pintadas y deformación por cuadro. */

export type Species = { glyph: string; back: string; flank: string; belly: string; mark: string; stripes: number; shape: number };

export const SPECIES: Species[] = [
  { glyph: "</>", back: "#8a2a06", flank: "#f2741b", belly: "#ffd9a8", mark: "#fff6ec", stripes: 3, shape: 1.12 },
  { glyph: "{ }", back: "#06174a", flank: "#1763d6", belly: "#8fd0ff", mark: "#ffe066", stripes: 0, shape: 1.3 },
  { glyph: "=>", back: "#26104f", flank: "#7b46d9", belly: "#e3c9ff", mark: "#7ff4ff", stripes: 1, shape: .82 },
  { glyph: "[ ]", back: "#7a5200", flank: "#f4bd12", belly: "#fff2b0", mark: "#14202c", stripes: 2, shape: 1.38 },
  { glyph: "&&", back: "#1d3440", flank: "#9fc3d1", belly: "#f4fbff", mark: "#e0426b", stripes: 0, shape: .74 },
  { glyph: "git", back: "#4d0708", flank: "#d6342c", belly: "#ffc2a6", mark: "#ffffff", stripes: 1, shape: .95 },
  { glyph: "404", back: "#06331f", flank: "#17a66a", belly: "#c9ffd9", mark: "#f6ff9a", stripes: 2, shape: .9 },
  { glyph: ";", back: "#0a3037", flank: "#12b5ab", belly: "#d0fff6", mark: "#ff9f4a", stripes: 0, shape: 1.05 },
];

const canvasTexture = (w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void, color = true) => {
  const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) paint(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
};

/* El lienzo del cuerpo se envuelve alrededor del pez: x = cola→cabeza, y = lomo→vientre→lomo. */
const W = 1024, H = 512;
const scales = (ctx: CanvasRenderingContext2D, light: string, shade: string) => {
  const step = 24;
  for (let col = Math.ceil(W * .76 / (step * .78)); col >= 0; col--) {
    for (let row = -1; row <= H / step; row++) {
      const x = col * step * .78, y = row * step + (col % 2 ? step / 2 : 0);
      ctx.lineWidth = 2.4; ctx.strokeStyle = shade;
      ctx.beginPath(); ctx.arc(x, y, step * .62, -1.25, 1.25); ctx.stroke();
      ctx.lineWidth = 1.6; ctx.strokeStyle = light;
      ctx.beginPath(); ctx.arc(x - 2.5, y, step * .56, -1, 1); ctx.stroke();
    }
  }
};

const skin = (s: Species) => canvasTexture(W, H, (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  [[0, s.back], [.2, s.flank], [.38, s.flank], [.5, s.belly], [.62, s.flank], [.8, s.flank], [1, s.back]].forEach(([at, c]) => g.addColorStop(at as number, c as string));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < s.stripes; i++) {
    const x = W * (.2 + i * (.5 / Math.max(1, s.stripes - 1 || 1)));
    ctx.save(); ctx.filter = "blur(3px)"; ctx.fillStyle = s.mark; ctx.globalAlpha = .92;
    ctx.beginPath(); ctx.moveTo(x - 24, 0); ctx.quadraticCurveTo(x + 22, H * .25, x - 14, H * .5); ctx.quadraticCurveTo(x + 22, H * .75, x - 24, H);
    ctx.lineTo(x + 24, H); ctx.quadraticCurveTo(x + 68, H * .75, x + 30, H * .5); ctx.quadraticCurveTo(x + 68, H * .25, x + 24, 0); ctx.fill();
    ctx.restore();
  }
  // Moteado irregular.
  let seed = s.glyph.charCodeAt(0) + 7; const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) {
    const y = random() * H;
    ctx.fillStyle = random() > .5 ? "rgba(0,0,0,.13)" : "rgba(255,255,255,.12)";
    ctx.beginPath(); ctx.arc(random() * W, y, 1 + random() * 3.5, 0, Math.PI * 2); ctx.fill();
  }
  scales(ctx, "rgba(255,255,255,.2)", "rgba(0,0,0,.28)");
  // Branquia y boca.
  ctx.strokeStyle = "rgba(0,0,0,.38)"; ctx.lineWidth = 6;
  for (const y of [H * .25, H * .75]) { ctx.beginPath(); ctx.ellipse(W * .75, y, 36, 108, 0, -1.4, 1.4); ctx.stroke(); }
  ctx.fillStyle = "rgba(40,0,0,.5)"; ctx.fillRect(W * .965, H * .22, 40, 7); ctx.fillRect(W * .965, H * .78, 40, 7);
  // El símbolo va como mancha natural en cada costado.
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = "800 92px ui-monospace, Consolas, monospace";
  ctx.lineWidth = 11; ctx.lineJoin = "round"; ctx.strokeStyle = "rgba(0,0,0,.45)"; ctx.fillStyle = s.mark;
  for (const [y, flip] of [[H * .27, 1], [H * .73, -1]]) {
    ctx.save(); ctx.translate(W * .5, y); ctx.scale(flip, 1);
    ctx.strokeText(s.glyph, 0, 0, 250); ctx.fillText(s.glyph, 0, 0, 250); ctx.restore();
  }
});

const relief = () => canvasTexture(W, H, (ctx) => {
  ctx.fillStyle = "#777"; ctx.fillRect(0, 0, W, H);
  scales(ctx, "rgba(255,255,255,.75)", "rgba(0,0,0,.75)");
}, false);

const finTexture = (color: string, edge: string) => canvasTexture(256, 256, (ctx) => {
  const g = ctx.createLinearGradient(256, 0, 0, 0);
  g.addColorStop(0, color); g.addColorStop(1, edge);
  ctx.fillStyle = g; ctx.globalAlpha = .82; ctx.fillRect(0, 0, 256, 256);
  ctx.globalAlpha = 1;
  for (let i = 0; i <= 22; i++) {
    ctx.strokeStyle = i % 2 ? "rgba(255,255,255,.34)" : "rgba(0,0,0,.3)"; ctx.lineWidth = i % 2 ? 2 : 3;
    ctx.beginPath(); ctx.moveTo(262, 128 + (i - 11) * 3); ctx.quadraticCurveTo(130, 128 + (i - 11) * 8, 0, i * 11.6); ctx.stroke();
  }
});

const eyeTexture = () => canvasTexture(256, 128, (ctx) => {
  ctx.fillStyle = "#e9e4cf"; ctx.fillRect(0, 0, 256, 128);
  // El polo superior de la esfera mira hacia fuera: las bandas forman iris y pupila.
  for (const [h, color] of [[58, "#5b3b0a"], [50, "#e0a21c"], [34, "#060606"]] as const) { ctx.fillStyle = color; ctx.fillRect(0, 0, 256, h); }
});

export type Fish = { group: THREE.Group; swim: (time: number, phase: number) => void; dispose: () => void };

export const createFish = (s: Species): Fish => {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [], materials: THREE.Material[] = [], textures: THREE.Texture[] = [];
  const keep = <T extends THREE.Texture>(t: T) => { textures.push(t); return t; };
  const flexible: { geometry: THREE.BufferGeometry; base: Float32Array }[] = [];
  const bend = (geometry: THREE.BufferGeometry) => flexible.push({ geometry, base: (geometry.attributes.position.array as Float32Array).slice() });

  // Cuerpo: secciones elípticas a lo largo del lomo. Mide 100 de largo.
  const profile = (u: number) => Math.max(.001, (.07 + .93 * Math.pow(Math.sin(Math.PI * Math.pow(u, .86)), .82)) * (u > .93 ? Math.sqrt((1 - u) / .07) : 1));
  const height = (u: number) => 19 * s.shape * profile(u);
  const width = (u: number) => 8.5 * profile(u);
  const body = new THREE.BufferGeometry();
  const rings = 56, around = 40, positions: number[] = [], uvs: number[] = [], index: number[] = [];
  for (let i = 0; i <= rings; i++) {
    const u = i / rings;
    for (let j = 0; j <= around; j++) {
      const a = (j / around) * Math.PI * 2;
      positions.push(-50 + u * 100, Math.cos(a) * height(u) * (Math.cos(a) < 0 ? .9 : 1), Math.sin(a) * width(u));
      uvs.push(u, 1 - j / around);
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < around; j++) {
    const a = i * (around + 1) + j, b = a + around + 1;
    index.push(a, a + 1, b, b, a + 1, b + 1);
  }
  body.setIndex(index);
  body.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  body.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  body.computeVertexNormals();
  const hide = new THREE.MeshPhysicalMaterial({ map: keep(skin(s)), bumpMap: keep(relief()), bumpScale: 1.6, roughness: .34, metalness: .22, clearcoat: .8, clearcoatRoughness: .2, iridescence: .45, iridescenceIOR: 1.35 });
  geometries.push(body); materials.push(hide); bend(body); group.add(new THREE.Mesh(body, hide));

  const membrane = new THREE.MeshStandardMaterial({ map: keep(finTexture(s.flank, s.mark)), transparent: true, side: THREE.DoubleSide, roughness: .45, metalness: .1, depthWrite: false });
  materials.push(membrane);
  const fin = (draw: (shape: THREE.Shape) => void, z = 0, bends = true) => {
    const shape = new THREE.Shape(); draw(shape);
    const geometry = new THREE.ShapeGeometry(shape, 20);
    geometry.computeBoundingBox();
    const box = geometry.boundingBox as THREE.Box3, uv = geometry.attributes.uv, p = geometry.attributes.position;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - box.min.x) / (box.max.x - box.min.x), (p.getY(i) - box.min.y) / (box.max.y - box.min.y));
    geometry.translate(0, 0, z);
    geometries.push(geometry); if (bends) bend(geometry);
    const mesh = new THREE.Mesh(geometry, membrane); group.add(mesh); return mesh;
  };
  const h = height(.5);
  fin((p) => { p.moveTo(-46, 2); p.bezierCurveTo(-58, 8, -66, 20, -76, 21 * s.shape); p.quadraticCurveTo(-65, 0, -76, -21 * s.shape); p.bezierCurveTo(-66, -20, -58, -8, -46, -2); });
  fin((p) => { p.moveTo(14, h * .86); p.bezierCurveTo(6, h + 15, -14, h + 14, -28, h * .55 + 9); p.lineTo(-24, h * .6); p.quadraticCurveTo(-6, h * .92, 14, h * .86); });
  fin((p) => { p.moveTo(-6, -h * .8); p.bezierCurveTo(-12, -h - 9, -24, -h - 9, -32, -h * .5 - 6); p.lineTo(-26, -h * .45); p.quadraticCurveTo(-14, -h * .72, -6, -h * .8); });
  const pectorals = [1, -1].map((side) => {
    const mesh = fin((p) => { p.moveTo(0, 2); p.bezierCurveTo(-9, 6, -19, 2, -22, -9); p.quadraticCurveTo(-9, -10, 0, -3); }, 0, false);
    mesh.position.set(18, -4, side * (width(.68) + .4)); mesh.rotation.y = side * -.5; return { mesh, side };
  });

  const eyeMap = keep(eyeTexture());
  const eyeMaterial = new THREE.MeshPhysicalMaterial({ map: eyeMap, roughness: .08, clearcoat: 1 });
  const eyeGeometry = new THREE.SphereGeometry(4.4, 24, 18);
  geometries.push(eyeGeometry); materials.push(eyeMaterial);
  for (const side of [1, -1]) {
    const eye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    eye.position.set(34, 4, side * (width(.84) - 2)); eye.rotation.x = side * Math.PI / 2; group.add(eye);
  }

  // La onda crece hacia la cola, como al nadar de verdad.
  const swim = (time: number, phase: number) => {
    flexible.forEach(({ geometry, base }) => {
      const p = geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = base[i * 3], tail = Math.max(0, (40 - x) / 100);
        p.setZ(i, base[i * 3 + 2] + Math.sin(time * 6 + phase + x * .055) * 11 * tail * tail);
      }
      p.needsUpdate = true;
    });
    pectorals.forEach(({ mesh, side }) => { mesh.rotation.y = side * (-.55 + Math.sin(time * 5 + phase) * .35); });
  };

  return { group, swim, dispose: () => { geometries.forEach((g) => g.dispose()); materials.forEach((m) => m.dispose()); textures.forEach((t) => t.dispose()); } };
};

/* Alga: cinta ondulada con borde irregular y nervio central. */
export type Kelp = { mesh: THREE.Mesh; sway: (time: number) => void };

export const createKelpMaterials = () => ["#2f8f4e", "#5f8a2c", "#1f7f6a"].map((color) => {
  const map = canvasTexture(128, 512, (ctx) => {
    const edge = (side: number, y: number) => 64 + side * (Math.sin(y / 512 * Math.PI * .92 + .12) * 46 + Math.sin(y * .075) * 9);
    ctx.beginPath(); ctx.moveTo(64, 0);
    for (let y = 0; y <= 512; y += 6) ctx.lineTo(edge(1, y), y);
    for (let y = 512; y >= 0; y -= 6) ctx.lineTo(edge(-1, y), y);
    ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.clip();
    ctx.strokeStyle = "rgba(220,255,190,.45)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(64, 0); ctx.lineTo(64, 512); ctx.stroke();
    ctx.lineWidth = 1.6;
    for (let y = 20; y < 512; y += 22) for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(64, y); ctx.quadraticCurveTo(64 + side * 30, y - 8, 64 + side * 56, y - 34); ctx.stroke(); }
    for (let i = 0; i < 240; i++) { ctx.fillStyle = i % 2 ? "rgba(0,30,10,.3)" : "rgba(235,255,200,.2)"; ctx.beginPath(); ctx.arc((i * 53) % 128, (i * 97) % 512, 1 + (i % 4), 0, Math.PI * 2); ctx.fill(); }
  });
  return new THREE.MeshStandardMaterial({ map, alphaTest: .45, side: THREE.DoubleSide, roughness: .55, emissive: color, emissiveIntensity: .12 });
});

export const createKelp = (material: THREE.Material, length: number, width: number, phase: number): Kelp => {
  const geometry = new THREE.PlaneGeometry(width, length, 3, 26);
  geometry.translate(0, length / 2, 0);
  const base = (geometry.attributes.position.array as Float32Array).slice();
  const sway = (time: number) => {
    const p = geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = base[i * 3 + 1], t = y / length;
      p.setX(i, base[i * 3] * (1 - t * .25) + Math.sin(time * 1.1 + phase + t * 4) * width * .85 * t);
      p.setZ(i, Math.sin(time * .9 + phase + t * 7) * width * .5 * t);
    }
    p.needsUpdate = true;
    geometry.computeVertexNormals();
  };
  sway(0);
  return { mesh: new THREE.Mesh(geometry, material), sway };
};
