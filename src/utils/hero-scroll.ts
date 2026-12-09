import { gsap, ScrollTrigger } from "./animation";

/** Al bajar, un círculo azul crece detrás del retrato y descubre el texto de fondo. */
export function createHeroScroll(root: HTMLElement) {
  const dark = root.querySelector<HTMLElement>("[data-hero-dark]");
  const media = root.querySelector<HTMLElement>("[data-hero-media]");
  const image = root.querySelector<HTMLElement>("[data-hero-image]");
  const canvas = root.querySelector<HTMLElement>("[data-hero-canvas]");
  const copy = root.querySelector<HTMLElement>("[data-hero-copy]");
  const word = root.querySelector<HTMLElement>("[data-hero-word]");
  const lines = [root.querySelector("[data-hero-line-one]"), root.querySelector("[data-hero-line-two]")];
  const tracks = Array.from(root.querySelectorAll<HTMLElement>(".hero-marquee-track"));
  if (!dark || !media || !image || !canvas) return () => {};

  const abort = new AbortController();
  const hojaSobreElHero = document.querySelector<HTMLElement>("[data-hoja]");
  let progress = 0;
  const tone = () => {
    const rect = root.getBoundingClientRect();
    const visible = rect.top < innerHeight && rect.bottom > 0;
    root.dataset.heroVisible = visible && !document.hidden ? "on" : "off";
    const hoja = hojaSobreElHero?.getBoundingClientRect().top ?? rect.bottom;
    if (rect.top < 64 && Math.min(rect.bottom, hoja) > 64) document.documentElement.dataset.tono = progress > .34 ? "oscuro" : "claro";
    else delete document.documentElement.dataset.tono;
  };
  // El texto de fondo nunca se detiene: el scroll solo lo acelera en su mismo sentido.
  const ritmo = { valor: 1 };
  const aplicarRitmo = () => tracks.forEach((track) => track.getAnimations().forEach((animation) => { animation.playbackRate = ritmo.valor; }));
  let frenar: gsap.core.Tween | null = null;
  const acelerar = (velocidad: number) => {
    const impulso = 1 + Math.min(4, Math.abs(velocidad) / 450);
    if (impulso <= ritmo.valor) return;
    frenar?.kill();
    ritmo.valor = impulso;
    aplicarRitmo();
    frenar = gsap.to(ritmo, { valor: 1, duration: 1.1, ease: "power2.out", onUpdate: aplicarRitmo });
  };

  const updateProgress = (value: number) => {
    progress = value;
    // Mientras corre la transición, las animaciones decorativas se detienen para no competir.
    root.dataset.heroMoving = progress > .02 ? "on" : "off";
    root.dataset.heroEffects = progress < .2 ? "on" : "off";
    root.dataset.heroDarkLines = progress > .001 ? "on" : "off";
    root.dataset.heroCardLines = progress < .5 ? "on" : "off";
    tone();
  };
  // El titular acompaña al puntero para dar profundidad detrás del retrato.
  if (word && matchMedia("(hover: hover)").matches) {
    const moveX = gsap.quickTo(word, "x", { duration: .7, ease: "power3.out" });
    root.addEventListener("pointermove", (event) => { if (progress < .1) moveX((event.clientX / innerWidth - .5) * -34); }, { passive: true, signal: abort.signal });
  }
  // Una pausa corta: si es larga, el desplazamiento se siente trabado.
  const espera = () => Math.round(innerHeight * .18);
  const chips = Array.from(root.querySelectorAll<HTMLElement>("[data-hero-chip]"));
  const context = gsap.context(() => {
    // Entrada al llegar a la sección (viene después de «Hola, soy»).
    const enter = gsap.timeline({ scrollTrigger: { trigger: root, start: "top 55%", once: true } });
    // Motion graphics de entrada: letras, retrato que se descubre y tecnologías que salen desde él.
    enter.from(root.querySelectorAll(".hero-word i"), { yPercent: 115, rotation: 8, duration: 1.1, stagger: .04, ease: "expo.out" })
      .fromTo(media, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.3, ease: "expo.inOut", clearProps: "clipPath" }, .1)
      .from(media.children, { scale: 1.18, transformOrigin: "50% 100%", duration: 1.6, ease: "expo.out", clearProps: "scale,transform" }, .35);
    chips.forEach((chip, i) => {
      enter.from(chip, {
        x: () => innerWidth / 2 - (chip.offsetLeft + chip.offsetWidth / 2),
        yPercent: () => ((innerHeight * .55 - chip.offsetTop) / Math.max(1, chip.offsetHeight)) * 100,
        scale: .2, autoAlpha: 0, duration: 1.1, ease: "back.out(1.3)",
      }, .75 + i * .06);
    });
    enter.from(root.querySelectorAll(".hero-actions"), { autoAlpha: 0, y: 48, scale: .9, duration: .9, ease: "back.out(1.5)", clearProps: "transform,opacity,visibility" }, 1.2);
    // Mientras espera, las etiquetas se abren con el scroll según su profundidad.
    chips.forEach((chip) => {
      const depth = Number(chip.dataset.depth ?? 1);
      gsap.fromTo(chip, { y: 36 * depth }, { y: -46 * depth, ease: "none", scrollTrigger: { trigger: root, start: "top top", end: () => "+=" + espera(), scrub: .25 } });
    });
    // El centrado del retrato pasa a GSAP para poder escalarlo desde la base.
    gsap.set(media, { xPercent: -50, x: 0, transformOrigin: "50% 100%" });
    const timeline = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: root, start: () => `top top-=${espera()}`, end: "bottom bottom", scrub: .6,
        invalidateOnRefresh: true,
        onUpdate: (self) => { updateProgress(self.progress); acelerar(self.getVelocity()); },
        onRefresh: (self) => updateProgress(self.progress),
      },
    });
    // Los botones y etiquetas se despiden mientras el círculo azul nace detrás de la persona.
    if (copy) timeline.to(copy, { autoAlpha: 0, y: -36, duration: .14, ease: "power1.in" }, 0);
    if (word) timeline.to(word, { yPercent: -18, scale: .94, duration: .4, ease: "power1.inOut" }, 0);
    timeline
      .fromTo(dark, { clipPath: "circle(0% at 50% 62%)" }, { clipPath: "circle(125% at 50% 62%)", duration: .55, ease: "power2.inOut" }, .04)
      .to(canvas, { autoAlpha: 0, duration: .12 }, .04)
      // La foto se desvanece al avanzar y queda solo el texto grande.
      .to(media, { autoAlpha: 0, scale: .92, duration: .32, ease: "power1.in" }, .12);
    // Las dos líneas se cruzan con el scroll, además de su movimiento propio.
    lines.forEach((line, i) => { if (line) timeline.fromTo(line, { xPercent: i ? -4 : 4 }, { xPercent: i ? 4 : -4, duration: 1 }, 0); });
    timeline.to({}, { duration: .1 }, .9);
  }, root);

  window.addEventListener("scroll", tone, { passive: true, signal: abort.signal });
  document.addEventListener("visibilitychange", tone, { signal: abort.signal });
  updateProgress(0);
  ScrollTrigger.refresh();
  return () => {
    abort.abort();
    context.revert();
    frenar?.kill();
    delete document.documentElement.dataset.tono;
    delete root.dataset.heroEffects;
    delete root.dataset.heroDarkLines;
    delete root.dataset.heroCardLines;
    delete root.dataset.heroVisible;
    delete root.dataset.heroMoving;
  };
}
