import { gsap, onAstroPageLoad, prefersReducedMotion } from "./animation";

/** Escribe y borra una lista de frases; solo avanza mientras la tarjeta está abierta. */
const typewriter = (element: HTMLElement) => {
  const words: string[] = JSON.parse(element.dataset.escribeCierre ?? "[]");
  let word = 0;
  let length = words[0]?.length ?? 0;
  let erasing = true;
  let timer = 0;
  const step = () => {
    length += erasing ? -1 : 1;
    element.textContent = words[word].slice(0, length);
    let wait = erasing ? 30 : 70;
    if (erasing && length === 0) { erasing = false; word = (word + 1) % words.length; wait = 280; }
    else if (!erasing && length === words[word].length) { erasing = true; wait = 2200; }
    timer = window.setTimeout(step, wait);
  };
  return {
    start: () => { if (words.length > 1) timer ||= window.setTimeout(step, 2200); },
    stop: () => { clearTimeout(timer); timer = 0; },
  };
};

const init = () => {
  if (prefersReducedMotion()) return;
  const root = document.querySelector<HTMLElement>("[data-seguimiento], [data-cierre]");
  if (root?.dataset.motionReady === "true") return;
  document.querySelectorAll<HTMLElement>("[data-seguimiento], [data-cierre]").forEach((el) => { el.dataset.motionReady = "true"; });
  const disposers: (() => void)[] = [];
  const texto = document.querySelector<HTMLElement>("[data-seguimiento]");
  const cierre = document.querySelector<HTMLElement>("[data-cierre]");
  if (!texto && !cierre) return;
  let ctx: gsap.Context | undefined;

  if (texto) texto.dataset.animadoTexto = "true";
  const narrow = matchMedia("(max-width: 899px)").matches;
  const writer = cierre?.querySelector<HTMLElement>("[data-escribe-cierre]") ? typewriter(cierre.querySelector<HTMLElement>("[data-escribe-cierre]")!) : null;
  if (cierre) cierre.dataset.animado = "true";

  ctx = gsap.context(() => {
    // Texto que se enciende palabra por palabra mientras se recorre.
    if (texto) {
      const words = texto.querySelectorAll<HTMLElement>("[data-w]");
      gsap.fromTo(words, { color: "rgba(16,27,51,.16)" }, { color: (_i: number, el: HTMLElement) => (el.classList.contains("fuerte") ? "#2f5fd0" : "rgb(16,27,51)"), stagger: .1, ease: "none", scrollTrigger: { trigger: texto, start: "top 78%", end: "bottom 52%", scrub: .5, refreshPriority: -1 } });
    }
    if (cierre) {
      const stage = cierre.querySelector<HTMLElement>(".escenario");
      const card = cierre.querySelector<HTMLElement>("[data-tarjeta]");
      const rule = cierre.querySelector<HTMLElement>("[data-regla]");
      const ring = cierre.querySelector<HTMLElement>("[data-aro]");
      const words = cierre.querySelectorAll<HTMLElement>("[data-palabra]");
      const items = cierre.querySelectorAll<HTMLElement>("[data-item]");
      if (!stage || !card) return;
      // La tarjeta ocupa todo el escenario y solo se recorta con clip-path (como en la referencia): no cambia el layout.
      const proxy = { p: 0 };
      let from = [0, 0, 0, 0];
      let to = [0, 0, 0, 0];
      const radius = 40;
      const measure = () => {
        const W = stage.clientWidth;
        const H = stage.clientHeight;
        const stageTop = stage.getBoundingClientRect().top;
        const ruleBottom = (rule?.getBoundingClientRect().bottom ?? stageTop + H * .35) - stageTop;
        const w0 = narrow ? W * .6 : Math.min(W * .24, 425);
        const w1 = Math.min(W - 32, 1180);
        const t1 = H * .085;
        const h1 = H * .8;
        card.style.setProperty("--w1", `${w1}px`);
        card.style.setProperty("--h1", `${h1}px`);
        card.style.setProperty("--t1", `${t1}px`);
        from = [ruleBottom + 40, (W - w0) / 2, 20];
        to = [t1, (W - w1) / 2, H + 60 - (t1 + h1)];
      };
      const apply = () => {
        const q = (i: number) => from[i] + (to[i] - from[i]) * proxy.p;
        card.style.clipPath = `inset(${q(0)}px ${q(1)}px ${q(2)}px round ${radius}px)`;
        if (ring) ring.style.clipPath = `inset(${q(0) - 3}px ${q(1) - 3}px ${q(2) - 3}px round ${radius + 3}px)`;
      };
      measure();
      apply();
      const onRefresh = () => { measure(); apply(); };
      let open = false;
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: cierre.querySelector(".pista"), start: "top top", end: "bottom bottom", scrub: .5, refreshPriority: -1, invalidateOnRefresh: true,
          onRefresh,
          onUpdate: (self) => {
            const now = self.progress > .6;
            if (now !== open) { open = now; if (open) writer?.start(); else writer?.stop(); }
          },
        },
      });
      // 1) La tarjeta crece desde estrecha hasta su tamaño final, cubriendo la marca; 2) la marca se apaga; 3) el contenido entra desenfocado.
      tl.to(proxy, { p: 1, ease: "power2.inOut", duration: .6, onUpdate: apply }, .05);
      tl.to(words, { opacity: 0, scale: .96, filter: "blur(6px)", duration: .3 }, .1);
      if (rule) tl.to(rule, { opacity: 0, duration: .25 }, .1);
      tl.fromTo(items, { autoAlpha: 0, y: 24, filter: "blur(8px)" }, { autoAlpha: 1, y: 0, filter: "blur(0px)", ease: "power2.out", duration: .25, stagger: .06 }, .4);
      tl.to({}, { duration: .1 });
    }
  });

  document.addEventListener("astro:before-swap", () => {
    writer?.stop(); disposers.forEach((d) => d()); ctx?.revert();
    document.querySelectorAll<HTMLElement>("[data-seguimiento], [data-cierre]").forEach((el) => { delete el.dataset.motionReady; });
    if (cierre) delete cierre.dataset.animado;
    if (texto) delete texto.dataset.animadoTexto;
  }, { once: true });
};

onAstroPageLoad(init);
