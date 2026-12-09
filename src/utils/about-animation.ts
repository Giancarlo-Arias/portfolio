import { gsap, ScrollTrigger, onAstroPageLoad, prefersReducedMotion } from "./animation";

/** Une los puntos del recorrido con curvas amplias, medidas sobre la página real. */
const createPath = (root: HTMLElement, onComplete?: (done: boolean) => void) => {
  const svg = root.querySelector<SVGSVGElement>("[data-trazo]");
  const guide = root.querySelector<SVGPathElement>("[data-trazo-guia]");
  const progressPath = root.querySelector<SVGPathElement>("[data-trazo-avance]");
  const nodes = [...root.querySelectorAll<HTMLElement>("[data-nodo]")];
  if (!svg || !guide || !progressPath || nodes.length < 2) return null;
  let points: { x: number; y: number }[] = [];
  let progress = prefersReducedMotion() ? 1 : 0;
  // Tabla de la altura máxima alcanzada a lo largo del trazo: el extremo sigue al scroll en vez de repartir el avance linealmente.
  let reach: { y: number; f: number }[] = [];

  const paint = () => {
    if (!points.length) return;
    const at = guide.getPointAtLength(guide.getTotalLength() * progress);
    progressPath.style.strokeDashoffset = String(1 - progress);
    // Sin avance, el extremo redondeado dejaría un punto suelto.
    progressPath.style.opacity = progress > 0 ? "1" : "0";
    const done = progress >= .995;
    if (root.hasAttribute("data-completo") !== done) { root.toggleAttribute("data-completo", done); onComplete?.(done); }
    nodes.forEach((node, i) => node.parentElement?.toggleAttribute("data-alcanzado", progress >= .995 || (progress > 0 && at.y >= points[i].y - 2)));
  };
  const build = () => {
    const bounds = root.getBoundingClientRect();
    points = nodes.map((node) => {
      const box = node.getBoundingClientRect();
      return { x: box.left + box.width / 2 - bounds.left, y: box.top + box.height / 2 - bounds.top };
    });
    const narrow = matchMedia("(max-width: 899px)").matches;
    // Las curvas entran y salen de cada nodo con tangente vertical.
    const startX = narrow ? points[0].x : bounds.width * .528;
    const first = points[0];
    let d = `M${startX} 0 C${startX} ${first.y * .515} ${first.x} ${first.y * .455} ${first.x} ${first.y}`;
    for (let i = 1; i < points.length; i++) {
      const from = points[i - 1];
      const to = points[i];
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      if (!narrow && i === 2) {
        // El lazo reproduce las proporciones del tramo entre el segundo y el tercer nodo.
        const x = (offset: number) => from.x + offset * dx / 620;
        const y = (offset: number) => from.y + offset * dy / 270;
        d += ` C${x(0)} ${y(110)} ${x(140)} ${y(160)} ${x(230)} ${y(132)}`;
        d += ` C${x(340)} ${y(98)} ${x(350)} ${y(-10)} ${x(276)} ${y(-14)}`;
        d += ` C${x(200)} ${y(-18)} ${x(190)} ${y(90)} ${x(270)} ${y(150)}`;
        d += ` C${x(360)} ${y(218)} ${x(620)} ${y(150)} ${to.x} ${to.y}`;
      } else {
        d += ` C${from.x} ${from.y + dy * .5} ${to.x} ${to.y - dy * .55} ${to.x} ${to.y}`;
      }
    }
    root.querySelector("[data-trazo-grad]")?.setAttribute("y2", String(bounds.height));
    svg.setAttribute("viewBox", `0 0 ${bounds.width} ${bounds.height}`);
    guide.setAttribute("d", d);
    progressPath.setAttribute("d", d);
    const total = guide.getTotalLength();
    reach = [];
    let top = 0;
    for (let i = 0; i <= 400; i++) {
      const point = guide.getPointAtLength(total * i / 400);
      top = Math.max(top, point.y);
      reach.push({ y: top, f: i / 400 });
    }
    paint();
  };
  // Se mide ya: ScrollTrigger pinta el avance en cuanto se crea.
  build();
  const observer = new ResizeObserver(build);
  observer.observe(root);
  return {
    set: (value: number) => { progress = value; paint(); },
    // El extremo del trazo llega a la altura `line` (px de viewport); al llegar al gancho el trazo queda completo.
    follow: (line: number) => {
      if (!reach.length || prefersReducedMotion()) return;
      const target = line - root.getBoundingClientRect().top;
      const hit = reach.find((item) => item.y >= target);
      const lastPoint = points[points.length - 1];
      progress = target >= lastPoint.y ? 1 : !hit ? 1 : target <= 0 ? 0 : hit.f;
      paint();
    },
    dispose: () => observer.disconnect(),
  };
};

/** Escribe y borra una lista de palabras, solo mientras está a la vista. */
const typewriter = (element: HTMLElement) => {
  const words: string[] = JSON.parse(element.dataset.escribe ?? "[]");
  let word = 0;
  let length = words[0]?.length ?? 0;
  let erasing = true;
  let timer = 0;
  const step = () => {
    length += erasing ? -1 : 1;
    element.textContent = words[word].slice(0, length);
    let wait = erasing ? 35 : 75;
    if (erasing && length === 0) { erasing = false; word = (word + 1) % words.length; wait = 250; }
    else if (!erasing && length === words[word].length) { erasing = true; wait = 1600; }
    timer = window.setTimeout(step, wait);
  };
  const stop = () => { clearTimeout(timer); timer = 0; };
  const watcher = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return stop();
    timer ||= window.setTimeout(step, 1600);
  });
  if (words.length > 1) watcher.observe(element);
  return () => { stop(); watcher.disconnect(); };
};

/**
 * Gafete colgante: se agarra y se jala (gira desde el gancho y estira la correa); al soltarlo
 * vuelve como un resorte, pasándose de largo y oscilando hasta quedar quieto.
 */
const createBadge = (hanger: HTMLElement, reduced: boolean) => {
  const card = hanger.querySelector<HTMLElement>("[data-carne]");
  const hook = hanger.querySelector<HTMLElement>(".gancho");
  const strap = card?.querySelector<HTMLElement>(".cinta");
  const body = card?.querySelector<HTMLElement>(".cuerpo");
  if (!card || !hook || !strap || !body) return () => {};
  const SWING_K = reduced ? 90 : 30; // rigidez del giro
  const SWING_C = reduced ? 20 : 1.7; // amortiguación del giro
  const PULL_K = reduced ? 200 : 150; // rigidez de la correa
  const PULL_C = reduced ? 30 : 7;
  const MAX_ANGLE = 75;
  const MAX_PULL = 170;
  let angle = 0, spin = 0, pull = 0, pullSpeed = 0, sway = 0;
  let dragging = false, visible = false, frame = 0, last = 0;
  let baseDistance = 1, prevAngle = 0, prevPull = 0, prevTime = 0;
  const abort = new AbortController();
  const strapLength = () => strap.offsetHeight || 104;

  const paint = () => {
    pull = Math.max(-26, pull);
    card.style.rotate = `${angle + sway}deg`;
    const sy = 1 + pull / strapLength();
    strap.style.scale = `1 ${sy}`;
    strap.style.setProperty("--sy", String(sy));
    body.style.translate = `0 ${pull}px`;
    card.style.setProperty("--g", String(Math.max(-30, Math.min(30, angle))));
  };
  const tick = (now: number) => {
    const dt = Math.min(.032, (now - last) / 1000 || .016);
    last = now;
    if (!dragging) {
      spin += (-SWING_K * angle - SWING_C * spin) * dt;
      angle += spin * dt;
      pullSpeed += (-PULL_K * pull - PULL_C * pullSpeed) * dt;
      pull += pullSpeed * dt;
    }
    sway = reduced ? 0 : Math.sin(now / 1100) * 1.2 * Math.max(0, 1 - Math.abs(angle) / 5);
    paint();
    const resting = !dragging && Math.abs(angle) < .03 && Math.abs(spin) < .05 && Math.abs(pull) < .05 && Math.abs(pullSpeed) < .1;
    frame = visible && (!resting || !reduced) ? requestAnimationFrame(tick) : 0;
  };
  const run = () => { if (!frame && visible) { last = performance.now(); frame = requestAnimationFrame(tick); } };
  const vector = (event: PointerEvent) => {
    const pivot = hook.getBoundingClientRect();
    const dx = event.clientX - (pivot.left + pivot.width / 2);
    const dy = Math.max(20, event.clientY - (pivot.top + pivot.height / 2));
    return { angle: Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, -Math.atan2(dx, dy) * 180 / Math.PI)), distance: Math.hypot(dx, dy) };
  };

  card.addEventListener("pointerdown", (event) => {
    dragging = true;
    card.setPointerCapture(event.pointerId);
    card.dataset.agarrado = "true";
    const v = vector(event);
    baseDistance = v.distance - pull;
    prevAngle = v.angle; prevPull = pull; prevTime = performance.now();
    spin = 0; pullSpeed = 0;
    run();
  }, { signal: abort.signal });
  card.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const v = vector(event);
    const now = performance.now();
    const elapsed = Math.max(8, now - prevTime) / 1000;
    // La correa cede: solo se estira una parte de lo que se jala, con tope.
    const nextPull = Math.max(-12, Math.min(MAX_PULL, (v.distance - baseDistance) * .75));
    spin = spin * .55 + ((v.angle - prevAngle) / elapsed) * .45;
    pullSpeed = pullSpeed * .55 + ((nextPull - prevPull) / elapsed) * .45;
    angle = v.angle; pull = nextPull;
    prevAngle = v.angle; prevPull = nextPull; prevTime = now;
  }, { signal: abort.signal });
  const release = (event: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    delete card.dataset.agarrado;
    if (card.hasPointerCapture(event.pointerId)) card.releasePointerCapture(event.pointerId);
    spin = Math.max(-500, Math.min(500, spin));
    pullSpeed = Math.max(-900, Math.min(900, pullSpeed));
    run();
  };
  card.addEventListener("pointerup", release, { signal: abort.signal });
  card.addEventListener("pointercancel", release, { signal: abort.signal });
  card.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    spin += event.key === "ArrowLeft" ? 150 : -150;
    run();
  }, { signal: abort.signal });

  const watcher = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) run(); });
  watcher.observe(hanger);
  // Al llegar el trazo al gancho el gafete cae y rebota.
  const arrival = new MutationObserver(() => {
    if (hanger.hasAttribute("data-alcanzado") && !reduced) { pullSpeed += 520; spin += 160; run(); }
  });
  arrival.observe(hanger, { attributes: true, attributeFilter: ["data-alcanzado"] });
  return () => { abort.abort(); watcher.disconnect(); arrival.disconnect(); cancelAnimationFrame(frame); card.style.rotate = ""; strap.style.scale = ""; body.style.translate = ""; };
};

/** Botón magnético: se acerca un poco al puntero y la mancha de color nace donde entra. */
const magnetic = (button: HTMLElement, signal: AbortSignal) => {
  const x = gsap.quickTo(button, "x", { duration: .45, ease: "power3.out" });
  const y = gsap.quickTo(button, "y", { duration: .45, ease: "power3.out" });
  button.addEventListener("pointermove", (event) => {
    const box = button.getBoundingClientRect();
    button.style.setProperty("--bx", `${((event.clientX - box.left) / box.width) * 100}%`);
    x((event.clientX - (box.left + box.width / 2)) * .18);
    y((event.clientY - (box.top + box.height / 2)) * .28);
  }, { signal });
  button.addEventListener("pointerenter", (event) => {
    const box = button.getBoundingClientRect();
    button.style.setProperty("--bx", `${((event.clientX - box.left) / box.width) * 100}%`);
  }, { signal });
  button.addEventListener("pointerleave", () => { x(0); y(0); }, { signal });
};

const initAboutAnimation = () => {
  const section = document.querySelector<HTMLElement>("[data-about]");
  if (!section || section.dataset.motionReady === "true") return;
  section.dataset.motionReady = "true";
  const reduced = prefersReducedMotion();
  const abort = new AbortController();
  const disposers: (() => void)[] = [() => abort.abort()];
  let ctx: gsap.Context | undefined;

  const pathRoot = section.querySelector<HTMLElement>("[data-recorrido]");
  // Con movimiento: el gafete y el saludo esperan a que el trazo termine y entonces se revelan.
  let revealIntro: (() => void) | undefined;
  const path = pathRoot ? createPath(pathRoot, (done) => { if (done) revealIntro?.(); }) : null;
  if (path) disposers.push(path.dispose);
  if (!reduced) pathRoot?.setAttribute("data-listo", "");

  // En pantallas táctiles no hay puntero: la fila que cruza el centro se resalta sola.
  if (matchMedia("(hover: none)").matches) {
    const watcher = new IntersectionObserver((entries) => entries.forEach((entry) => entry.target.toggleAttribute("data-activo", entry.isIntersecting)), { rootMargin: "-48% 0px -48% 0px" });
    section.querySelectorAll("[data-servicio]").forEach((row) => watcher.observe(row));
    disposers.push(() => watcher.disconnect());
  }

  // El gráfico solo se anima mientras está a la vista.
  const chart = section.querySelector("[data-grafico]");
  if (chart) {
    const watcher = new IntersectionObserver(([entry]) => chart.toggleAttribute("data-vivo", entry.isIntersecting));
    watcher.observe(chart);
    disposers.push(() => watcher.disconnect());
  }

  if (!reduced) section.querySelectorAll<HTMLElement>("[data-escribe]").forEach((element) => disposers.push(typewriter(element)));

  // El gafete se puede agarrar siempre; con movimiento reducido vuelve sin rebote.
  const hanger = section.querySelector<HTMLElement>(".colgante");
  if (hanger) disposers.push(createBadge(hanger, reduced));
  if (!reduced && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    section.querySelectorAll<HTMLElement>("[data-magnetico]").forEach((button) => magnetic(button, abort.signal));
  }

  document.addEventListener("astro:before-swap", () => {
    disposers.forEach((dispose) => dispose());
    ctx?.revert();
    delete section.dataset.motionReady;
  }, { once: true });
  if (reduced) return;

  ctx = gsap.context(() => {
    gsap.from("[data-about-title]", { autoAlpha: 0, y: 40, duration: .9, ease: "power3.out", scrollTrigger: { trigger: "[data-about-title]", start: "top 90%", once: true, refreshPriority: -1 } });
    // El bloque se abre desde el centro y corre completo: no queda a medias ni frena el scroll.
    gsap.utils.toArray<HTMLElement>("[data-expandir]").forEach((block) => {
      const radius = getComputedStyle(block).borderTopLeftRadius;
      gsap.timeline({ scrollTrigger: { trigger: block, start: "top 78%", once: true, refreshPriority: -1 } })
        .fromTo(block, { clipPath: `inset(30% 28% 30% 28% round ${radius})` }, { clipPath: `inset(0% 0% 0% 0% round ${radius})`, duration: 1.1, ease: "power3.inOut", clearProps: "clipPath" })
        .from(block.querySelectorAll("[data-expandir-item]"), { opacity: 0, y: 30, duration: .7, stagger: .12, ease: "power3.out" }, .65)
        .from(block.querySelectorAll("[data-linea]"), { strokeDashoffset: 1, duration: .9, stagger: .08, ease: "power2.inOut" }, .7)
        .from(block.querySelectorAll("[data-nodito]"), { opacity: 0, scale: .6, transformOrigin: "50% 50%", duration: .6, stagger: .1, ease: "back.out(1.7)" }, 1);
    });
    gsap.utils.toArray<HTMLElement>("[data-about-rise], [data-servicio]").forEach((element) => {
      gsap.from(element, { autoAlpha: 0, y: 28, duration: .7, ease: "power3.out", scrollTrigger: { trigger: element, start: "top 92%", once: true, refreshPriority: -1 } });
    });
    // Saludo: cada línea sube desde una máscara y el resto entra desenfocado; el gafete cae al final.
    const lines = section.querySelectorAll<HTMLElement>("[data-linea-yo]");
    const extras = section.querySelectorAll<HTMLElement>(".presenta .rol, .presenta .boton");
    if (hanger && lines.length) {
      gsap.set(lines, { yPercent: 115 });
      gsap.set(extras, { autoAlpha: 0, y: 18, filter: "blur(8px)" });
      gsap.set(hanger, { autoAlpha: 0 });
      const badge = hanger.querySelector<HTMLElement>("[data-carne]");
      if (badge) gsap.set(badge, { y: -60 });
      let played = false;
      revealIntro = () => {
        if (played) return;
        played = true;
        gsap.timeline()
          .to(lines, { yPercent: 0, duration: 1.1, ease: "expo.out", stagger: .12 })
          .to(extras, { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: .8, ease: "power3.out", stagger: .12, clearProps: "filter" }, .35)
          .to(hanger, { autoAlpha: 1, duration: .3 }, .1);
        if (badge) gsap.to(badge, { y: 0, duration: 1.2, ease: "power3.out", clearProps: "transform" });
      };
      if (pathRoot?.hasAttribute("data-completo")) revealIntro();
    }
    if (pathRoot && path) {
      ScrollTrigger.create({
        trigger: pathRoot, start: "top bottom", end: "bottom top", refreshPriority: -1,
        onUpdate: () => path.follow(innerHeight * .62),
        onRefresh: () => path.follow(innerHeight * .62),
      });
    }

    // La maqueta persigue al cursor y se inclina según su velocidad.
    const list = section.querySelector<HTMLElement>("[data-servicios]");
    const card = section.querySelector<HTMLElement>("[data-vista-flotante]");
    if (list && card && card.parentElement && matchMedia("(hover: hover)").matches) {
      const host = card.parentElement;
      const x = gsap.quickTo(card, "x", { duration: .9, ease: "power3.out" });
      const y = gsap.quickTo(card, "y", { duration: .9, ease: "power3.out" });
      list.addEventListener("pointermove", (event) => {
        const row = (event.target as HTMLElement).closest<HTMLElement>("[data-vista]");
        if (!row) return;
        // Foco de luz que sigue al puntero dentro de la fila.
        const rowBox = row.getBoundingClientRect();
        row.style.setProperty("--mx", `${event.clientX - rowBox.left}px`);
        row.style.setProperty("--my", `${event.clientY - rowBox.top}px`);
        const bounds = host.getBoundingClientRect();
        x(Math.min(event.clientX - bounds.left + 28, bounds.width - card.offsetWidth - 16));
        y(event.clientY - bounds.top - card.offsetHeight / 2);
        card.dataset.actual = row.dataset.vista;
        card.dataset.visible = "true";
      }, { signal: abort.signal });
      list.addEventListener("pointerleave", () => delete card.dataset.visible, { signal: abort.signal });
    }
  }, section);
};

onAstroPageLoad(initAboutAnimation);
