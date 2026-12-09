import { gsap, onAstroPageLoad, prefersReducedMotion } from "./animation";

// Vistas por sitio: la captura mide 5 alturas de ventana (800×2500 sobre 16:10).
const STEPS = 5;

const initProjectsStory = () => {
  const section = document.querySelector<HTMLElement>("[data-projects]");
  if (!section || section.dataset.motionReady === "true") return;
  section.dataset.motionReady = "true";
  if (prefersReducedMotion()) return;

  const stage = section.querySelector<HTMLElement>("[data-story-stage]");
  const counter = section.querySelector<HTMLElement>("[data-story-current]");
  const panels = [...section.querySelectorAll<HTMLElement>("[data-panel]")];
  const titles = [...section.querySelectorAll<HTMLElement>("[data-story-title]")];
  const descs = [...section.querySelectorAll<HTMLElement>("[data-story-desc]")];
  const links = [...section.querySelectorAll<HTMLElement>("[data-story-link]")];
  const facts = [...section.querySelectorAll<HTMLElement>("[data-story-fact]")];
  const total = panels.length;
  if (!stage || total === 0) return;

  section.dataset.story = "true";

  const ctx = gsap.context(() => {
    // Recorrido automático de cada sitio: pasos con pausa, en bucle, solo cuando está al centro.
    const strips = panels.map((panel) => panel.querySelector<HTMLElement>("[data-story-strip]"));
    const films = panels.map((panel) => panel.querySelector<HTMLVideoElement>("[data-story-film]"));
    const tours = panels.map((panel, i) => {
      const strip = strips[i];
      const load = panel.querySelector<HTMLElement>(".load");
      const film = films[i];
      // Con video, la página baja cuando termina y al volver arriba el video empieza de nuevo.
      const tl = gsap.timeline(film
        ? { paused: true, onComplete: () => { film.currentTime = 0; film.play().catch(() => {}); } }
        : { paused: true, repeat: -1, repeatDelay: 0.4 });
      if (!strip) return tl;
      for (let k = 1; k < STEPS; k += 1) {
        tl.to(strip, { yPercent: -(100 / STEPS) * k, duration: 1.1, ease: "power3.inOut" }, k === 1 ? (film ? 0.4 : 1.2) : ">+1.5");
      }
      tl.to(strip, { yPercent: 0, duration: 1.4, ease: "power3.inOut" }, ">+1.5");
      if (load) tl.fromTo(load, { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: 1.2, ease: "none" }, 0).to(load, { opacity: 0, duration: 0.3 }, ">");
      return tl;
    });

    // La captura que sale regresa arriba con suavidad en lugar de saltar.
    const returns: (gsap.core.Tween | undefined)[] = [];
    const play = (i: number) => {
      returns[i]?.kill();
      const strip = strips[i];
      if (strip) gsap.set(strip, { yPercent: 0 });
      const film = films[i];
      if (!film) { tours[i].restart(); return; }
      tours[i].pause(0);
      film.currentTime = 0;
      film.play().catch(() => {});
    };
    const rest = (i: number) => {
      tours[i].pause();
      films[i]?.pause();
      const strip = strips[i];
      returns[i]?.kill();
      if (strip) returns[i] = gsap.to(strip, { yPercent: 0, duration: 0.8, ease: "power3.out" });
    };

    films.forEach((film, i) => {
      if (!film) return;
      const scrollPage = () => tours[i].restart();
      film.addEventListener("ended", scrollPage);
      document.addEventListener("astro:before-swap", () => film.removeEventListener("ended", scrollPage), { once: true });
    });

    let current = -1;
    const setActive = (index: number) => {
      if (index === current) return;
      const previous = current;
      current = index;
      const dir = previous < index ? 1 : -1;
      if (counter) counter.textContent = String(index + 1).padStart(2, "0");
      links.forEach((el, i) => el.toggleAttribute("data-active", i === index));
      // El texto anterior sale rápido y sin dejar estados colgados al desplazarse deprisa.
      const swap = (items: HTMLElement[], y: number) => {
        items.forEach((el, i) => {
          if (i === index) {
            el.setAttribute("data-active", "true");
            if (previous < 0) gsap.set(el, { autoAlpha: 1, y: 0, overwrite: true });
            else gsap.fromTo(el, { autoAlpha: 0, y: y * dir * 0.5 }, { autoAlpha: 1, y: 0, duration: 0.42, delay: 0.08, ease: "power3.out", overwrite: true });
          } else if (i === previous && el.hasAttribute("data-active")) {
            gsap.to(el, {
              autoAlpha: 0,
              y: -y * dir * 0.3,
              duration: 0.18,
              ease: "power2.out",
              overwrite: true,
              onComplete: () => { if (current !== i) el.removeAttribute("data-active"); },
            });
          } else {
            el.removeAttribute("data-active");
            gsap.set(el, { autoAlpha: 0, y: 0, overwrite: true });
          }
        });
      };
      swap(titles, 22);
      swap(descs, 12);
      swap(facts, 12);
      panels.forEach((_, i) => { if (i === index) play(i); else if (i === previous) rest(i); });
    };

    // Baraja: las siguientes asoman detrás con profundidad, y la que pasa se aparta hacia la izquierda.
    const offset = () => (innerWidth >= 900 ? .05 : .055);
    const render = (x: number) => {
      const width = panels[0].offsetWidth;
      panels.forEach((panel, i) => {
        const d = i - x;
        const behind = Math.max(0, d);
        const gone = Math.max(0, -d);
        gsap.set(panel, {
          xPercent: -50,
          yPercent: -50,
          x: gone ? -Math.pow(gone, 1.15) * width * .42 : behind * width * offset(),
          y: gone ? gone * 24 : behind * 10,
          rotation: gone ? -Math.min(gone, 1) * 4.5 : 0,
          scale: gone ? 1 - Math.min(gone, 1) * .08 : 1 - behind * .065,
          autoAlpha: gone ? Math.max(0, 1 - gone * 1.85) : behind === 0 ? 1 : Math.max(0, 1 - behind * .36),
          zIndex: total - i,
          force3D: true,
        });
      });
      setActive(Math.max(0, Math.min(total - 1, Math.round(x))));
    };
    render(0);

    // Carga, en orden de lectura: título, nombre, texto e índice mientras se descubre la ventana.
    if (window.scrollY < 40) {
      const name = titles[0]?.querySelector<HTMLElement>(".story-name");
      if (name && !name.querySelector("i")) {
        name.innerHTML = (name.textContent ?? "").trim().split(" ")
          .map((word) => `<b>${[...word].map((char) => `<i>${char}</i>`).join("")}</b>`).join(" ");
      }
      const windows = panels.map((panel) => panel.querySelector<HTMLElement>(".window"));
      const intro = gsap.timeline({ delay: .1, defaults: { ease: "expo.out", duration: 1.1 } });
      intro.from(".story-heading .word > span", { yPercent: 110, stagger: .07 }, 0)
        .from(".story-eyebrow", { autoAlpha: 0, y: 12 }, .25);
      const type = titles[0]?.querySelector(".story-type");
      if (type) intro.from(type, { autoAlpha: 0, x: -24 }, .3);
      if (name) intro.from(name.querySelectorAll("i"), { yPercent: 120, stagger: .028 }, .35);
      if (descs[0]) intro.from(descs[0], { autoAlpha: 0, y: 18 }, .6);
      if (facts[0]) intro.from(facts[0].children, { autoAlpha: 0, y: 14, stagger: .08, duration: .8 }, .9);
      intro.from(".story-nav li", { autoAlpha: 0, x: -22, stagger: .07, duration: .8 }, .7)
        .from(".story-side > a", { autoAlpha: 0, y: 16, stagger: .08, duration: .8 }, 1);
      if (windows[0]) {
        intro.fromTo(windows[0], { clipPath: "inset(100% 0% 0% 0% round 22px)", y: 90 }, { clipPath: "inset(-12% -12% -12% -12% round 22px)", y: 0, duration: 1.35, ease: "expo.inOut", clearProps: "clipPath,transform" }, .15);
      }
      // Las de atrás salen de detrás de la primera, como al abrir una baraja.
      windows.slice(1, 3).forEach((card, i) => {
        if (card) intro.from(card, { x: () => -panels[0].offsetWidth * offset() * (i + 1), autoAlpha: 0, duration: 1, clearProps: "transform,opacity,visibility" }, 1.15 + i * .12);
      });
    }

    // La sección se fija y el cambio de tarjetas sigue el scroll de forma continua con ajuste suave al soltar.
    const state = { x: 0 };
    const steps = Math.max(1, total - 1);
    gsap.to(state, {
      x: total - 1,
      ease: "none",
      onUpdate: () => render(state.x),
      scrollTrigger: {
        trigger: stage,
        start: "top top",
        end: () => `+=${Math.round(window.innerHeight * 0.52 * steps)}`,
        pin: true,
        scrub: 0.4,
        snap: total > 1 ? {
          snapTo: 1 / steps,
          duration: { min: 0.2, max: 0.5 },
          delay: 0.08,
          ease: "power2.out",
        } : undefined,
        // Va antes que el hero en la página: sus posiciones se calculan primero.
        refreshPriority: 1,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onRefresh: () => render(state.x),
      },
    });

    // Fuera de pantalla no se reproduce nada.
    const watcher = new IntersectionObserver(([entry]) => {
      const film = films[current];
      if (!entry.isIntersecting) { film?.pause(); tours[current]?.pause(); }
      else if (film && !film.ended) film.play().catch(() => {});
      else tours[current]?.resume();
    });
    watcher.observe(stage);
    return () => watcher.disconnect();
  }, section);

  document.addEventListener("astro:before-swap", () => ctx.revert(), { once: true });
};

onAstroPageLoad(initProjectsStory);
