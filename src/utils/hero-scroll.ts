import { gsap, ScrollTrigger } from "./animation";

/** Encoge la tarjeta y mantiene la escena sincronizada con el desplazamiento. */
export function createHeroScroll(root: HTMLElement) {
  const card = root.querySelector<HTMLElement>("[data-hero]");
  const media = root.querySelector<HTMLElement>("[data-hero-media]");
  const image = root.querySelector<HTMLElement>("[data-hero-image]");
  const canvas = root.querySelector<HTMLElement>("[data-hero-canvas]");
  const veil = root.querySelector<HTMLElement>("[data-hero-veil]");
  const signature = root.querySelector<SVGPathElement>("[data-hero-signature] path");
  const monogram = root.querySelector<HTMLElement>("[data-hero-monogram]");
  const signatureBox = root.querySelector<SVGSVGElement>("[data-hero-signature]");
  const tracks = Array.from(root.querySelectorAll<HTMLElement>(".hero-marquee-track"));
  if (!card || !media || !image || !canvas || !veil || !signature || !signatureBox || !monogram) return () => {};

  const abort = new AbortController();
  let progress = 0;
  const tone = () => {
    const rect = root.getBoundingClientRect();
    const visible = rect.top < innerHeight && rect.bottom > 0;
    root.dataset.heroVisible = visible && !document.hidden ? "on" : "off";
    if (visible) document.documentElement.dataset.tono = progress > .06 ? "oscuro" : "claro";
    else delete document.documentElement.dataset.tono;
  };
  // Cuadro ajustado a la persona: de la cabeza al pecho, medido sobre el retrato.
  const escala = () => (innerWidth < 768 ? .64 : .48);
  const marco = () => {
    const ancho = card.offsetWidth, alto = card.offsetHeight;
    const arriba = media.offsetTop + media.offsetHeight * .055;
    const lado = Math.min(media.offsetHeight * .685, ancho * .94, alto - arriba);
    return { ancho, alto, arriba, lado };
  };
  const colocar = () => {
    const { lado } = marco();
    const visible = lado * escala();
    monogram.style.top = `${card.offsetHeight * .48 - visible / 2 - 28}px`;
    signatureBox.style.width = `${visible * 1.55}px`;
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
    root.dataset.heroEffects = progress < .7 ? "on" : "off";
    root.dataset.heroDarkLines = progress > .001 ? "on" : "off";
    root.dataset.heroCardLines = progress < .7 ? "on" : "off";
    tone();
  };
  const context = gsap.context(() => {
    const timeline = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: root, start: "top top", end: "bottom bottom", scrub: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => { updateProgress(self.progress); acelerar(self.getVelocity()); },
        onRefresh: (self) => { colocar(); updateProgress(self.progress); },
      },
    });
    timeline.to(card, {
        scale: escala,
        // El centro del cuadro queda a la altura del texto aunque se escale desde el centro de la tarjeta.
        y: () => { const { alto, arriba, lado } = marco(); return alto * -.02 - escala() * (arriba + lado / 2 - alto / 2); },
        duration: .72,
      }, 0)
      .fromTo(card, { clipPath: "inset(0px 0px 0px 0px)" }, { clipPath: () => {
        const { ancho, alto, arriba, lado } = marco();
        const lados = (ancho - lado) / 2;
        return `inset(${arriba}px ${lados}px ${alto - arriba - lado}px ${lados}px)`;
      }, duration: .24, ease: "power2.out" }, 0)
      // Sin el desvanecido inferior, el borde del cuadro corta a la persona sin dejar hueco.
      .to(image, { "--desvanecer": "100%", duration: .2 }, 0)
      .to(image, { filter: "grayscale(1) sepia(.45) hue-rotate(95deg)", duration: .62 }, .1)
      .to(veil, { opacity: .82, duration: .65 }, .08)
      .to(canvas, { opacity: 0, duration: .2 }, .4)
      .to(signature, { opacity: 1, duration: .01 }, .48)
      .to(signature, { strokeDashoffset: 0, duration: .31 }, .49)
      .to(monogram, { opacity: 1, duration: .12 }, .78)
      .to({}, { duration: .15 }, .85);
  }, root);

  window.addEventListener("scroll", tone, { passive: true, signal: abort.signal });
  document.addEventListener("visibilitychange", tone, { signal: abort.signal });
  colocar();
  updateProgress(0);
  ScrollTrigger.refresh();
  return () => {
    abort.abort();
    context.revert();
    frenar?.kill();
    monogram.style.removeProperty("top");
    signatureBox.style.removeProperty("width");
    delete document.documentElement.dataset.tono;
    delete root.dataset.heroEffects;
    delete root.dataset.heroDarkLines;
    delete root.dataset.heroCardLines;
    delete root.dataset.heroVisible;
  };
}
