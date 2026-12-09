import { gsap, onAstroPageLoad, prefersReducedMotion } from "./animation";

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

    const strips = panels.map((panel) => panel.querySelector<HTMLElement>("[data-story-strip]"));
    const films = panels.map((panel) => panel.querySelector<HTMLVideoElement>("[data-story-film]"));
    const tours = panels.map((panel, i) => {
      const strip = strips[i];
      const load = panel.querySelector<HTMLElement>(".load");
      const film = films[i];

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

    const vistas = panels.map((panel) => panel.querySelector<HTMLElement>(".win"));
    const cargas: (gsap.core.Timeline | undefined)[] = [];
    const descargar = (i: number) => {
      cargas[i]?.kill();
      const vista = vistas[i];
      if (vista) gsap.set(vista, { opacity: 0 });
    };
    const cargar = (i: number) => {
      const vista = vistas[i];
      if (!vista || vista.style.opacity === "") return;
      const media = vista.firstElementChild;
      const linea = strips[i] ? null : panels[i].querySelector<HTMLElement>(".load");
      cargas[i]?.kill();
      const tl = gsap.timeline({ onComplete: () => { gsap.set(vista, { clearProps: "opacity,filter" }); } });
      if (linea) tl.fromTo(linea, { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: .7, ease: "power2.inOut" }, 0).to(linea, { opacity: 0, duration: .25 }, ">");
      tl.fromTo(vista, { opacity: 0, filter: "blur(18px)" }, { opacity: 1, filter: "blur(0px)", duration: 1, ease: "power2.out" }, .1);
      if (media) tl.fromTo(media, { scale: 1.12, transformOrigin: "50% 0%" }, { scale: 1, duration: 1.4, ease: "expo.out" }, .1);
      cargas[i] = tl;
    };

    let current = -1;
    let entradaPendiente = window.scrollY < 40;
    let cambios: gsap.core.Timeline | undefined;
    let intro: gsap.core.Timeline | undefined;
    const setActive = (index: number) => {
      if (index === current) return;
      const previous = current;
      current = index;
      const dir = previous < index ? 1 : -1;
      if (counter) counter.textContent = String(index + 1).padStart(2, "0");
      links.forEach((el, i) => el.toggleAttribute("data-active", i === index));
      panels.forEach((el, i) => el.toggleAttribute("data-front", i === index));
      if (previous >= 0 && intro && intro.progress() < 1) intro.progress(1).pause();
      cambios?.kill();
      const grupos = [titles, descs, facts];
      const hijos = (el: HTMLElement) => [el, ...el.querySelectorAll<HTMLElement>(".story-type, .story-name .word > span, li")];
      grupos.forEach((items) => items.forEach((el, i) => {
        gsap.killTweensOf(hijos(el));
        gsap.set(hijos(el), { clearProps: "opacity,visibility,transform" });
        el.toggleAttribute("data-active", i === index || (previous >= 0 && i === previous));
      }));
      if (previous >= 0) {
        cambios = gsap.timeline({ defaults: { ease: "power3.out" }, onComplete: () => {
          grupos.forEach((items) => items.forEach((el, i) => {
            if (i !== current) el.removeAttribute("data-active");
            gsap.set(hijos(el), { clearProps: "opacity,visibility,transform" });
          }));
        } });
        const anterior = [titles[previous]?.querySelector(".story-type"), descs[previous], ...Array.from(facts[previous]?.children ?? [])].filter(Boolean);
        const palabrasAnteriores = titles[previous]?.querySelectorAll(".story-name .word > span") ?? [];
        const siguientes = [titles[index]?.querySelector(".story-type"), descs[index], ...Array.from(facts[index]?.children ?? [])].filter(Boolean);
        const palabras = titles[index]?.querySelectorAll(".story-name .word > span") ?? [];
        cambios.to(anterior, { opacity: 0, y: -8 * dir, duration: .25, stagger: .015 }, 0)
          .to(palabrasAnteriores, { yPercent: -115 * dir, duration: .25, stagger: .015 }, 0)
          .set([titles[previous], descs[previous], facts[previous]].filter(Boolean), { visibility: "hidden" }, .25)
          .fromTo(siguientes, { opacity: 0, y: 10 * dir }, { opacity: 1, y: 0, duration: .5, stagger: .025 }, .25)
          .fromTo(palabras, { yPercent: 115 * dir }, { yPercent: 0, duration: .55, stagger: .025 }, .25);
      }
      panels.forEach((_, i) => { if (i === index && !entradaPendiente) play(i); else if (i === previous) rest(i); });
      if (previous >= 0) {
        panels.forEach((_, i) => { if (i > index + 1) descargar(i); });
        cargar(index);
      }
    };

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
    panels.forEach((_, i) => { if (i > current) descargar(i); });

    if (entradaPendiente) {
      const todos = (selector: string) => [...section.querySelectorAll<HTMLElement>(selector)];
      const heading = todos(".story-heading .word > span");
      const eyebrow = todos(".story-eyebrow");
      const type = [...(titles[0]?.querySelectorAll<HTMLElement>(".story-type") ?? [])];
      const name = [...(titles[0]?.querySelectorAll<HTMLElement>(".story-name .word > span") ?? [])];
      const desc = descs[0] ? [descs[0]] : [];
      const nav = todos(".story-nav li");
      const datos = [...(facts[0]?.children ?? [])] as HTMLElement[];
      const lados = todos(".story-side > *");
      const mascaras = todos(".story-heading .word, .story-name, .story-name .word");
      const windows = panels.slice(0, 3).map((panel) => panel.querySelector<HTMLElement>(".window")).filter((el): el is HTMLElement => !!el);
      const [frente, ...fondo] = windows;
      const barra = document.querySelector<HTMLElement>(".site-nav-row");
      const textos = [...heading, ...eyebrow, ...type, ...name, ...desc, ...nav, ...datos, ...lados];
      const visible = { opacity: 1, x: 0, filter: "blur(0px)" };

      gsap.set(mascaras, { overflow: "visible" });
      gsap.set(textos, { opacity: 0, x: -36, filter: "blur(10px)" });
      gsap.set(windows, { opacity: 0 });
      descargar(0);
      if (barra) gsap.set(barra, { opacity: 0, y: -12 });

      const limpiar = () => {
        gsap.set([...textos, ...windows, ...(barra ? [barra] : [])], { clearProps: "transform,opacity,filter" });
        gsap.set(mascaras, { clearProps: "overflow" });
      };

      const crear = () => {
        const caja = frente.getBoundingClientRect();
        const x = innerWidth / 2 - (caja.left + caja.width / 2);
        const y = innerHeight / 2 - (caja.top + caja.height / 2);
        const scale = Math.max(1, Math.min(1.3, innerWidth * .94 / caja.width, innerHeight * .84 / caja.height));
        const tl = gsap.timeline({ defaults: { ease: "power3.out", duration: .9 } });
        tl.fromTo(frente, { opacity: 0, x, y: y + 80, scale: scale * .9, rotationX: 14, transformPerspective: 1400 }, { opacity: 1, y, scale, rotationX: 0, duration: 1.2, ease: "expo.out" }, 0)
          .call(() => { entradaPendiente = false; if (current >= 0) { play(current); cargar(current); } }, undefined, .35)
          .to(frente, { x: 0, y: 0, scale: 1, duration: 1.3, ease: "power4.inOut" }, 1.55);
        if (barra) tl.to(barra, { opacity: 1, y: 0 }, 2.15);
        tl.to(heading, { ...visible, stagger: .08 }, 2.2)
          .fromTo(fondo, { opacity: 0, x: (i: number) => -caja.width * .08 * (i + 1) }, { opacity: 1, x: 0, stagger: .1 }, 2.45)
          .to(eyebrow, visible, 2.38)
          .to(type, visible, 2.5)
          .to(name, { ...visible, stagger: .09 }, 2.6)
          .to(desc, visible, 2.75)
          .to(nav, { ...visible, stagger: .07 }, 2.85)
          .to(datos, { ...visible, stagger: .11 }, 2.95)
          .to(lados, { ...visible, stagger: .08 }, 3.15);
        return tl;
      };

      const escucha = new AbortController();
      const apurar = () => { intro?.timeScale(3.5); };
      ["wheel", "touchstart", "keydown", "pointerdown"].forEach((evento) => window.addEventListener(evento, apurar, { passive: true, signal: escucha.signal }));
      document.addEventListener("astro:before-swap", () => escucha.abort(), { once: true, signal: escucha.signal });
      const terminar = () => { limpiar(); escucha.abort(); };

      const transition = (document as Document & { activeViewTransition?: { finished: Promise<unknown> } | null }).activeViewTransition;
      const vistaLista = transition ? transition.finished.catch(() => {}) : Promise.resolve();
      const primera = vistas[0]?.querySelector("img");
      const mediaLista = Promise.race([Promise.all([document.fonts.ready, primera?.decode().catch(() => {})]), new Promise((resolve) => setTimeout(resolve, 900))]);
      void Promise.all([vistaLista, mediaLista]).then(() => requestAnimationFrame(() => {
        if (!section.isConnected || !frente) return;
        if (current !== 0) {
          terminar();
          entradaPendiente = false;
          play(current);
          cargar(current);
          return;
        }
        intro = crear();
        intro.eventCallback("onComplete", terminar);
      }));
    }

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

        refreshPriority: 1,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onRefresh: () => render(state.x),
      },
    });

    const watcher = new IntersectionObserver(([entry]) => {
      const film = films[current];
      if (!entry.isIntersecting) { film?.pause(); tours[current]?.pause(); }
      else if (entradaPendiente) return;
      else if (film && !film.ended) film.play().catch(() => {});
      else tours[current]?.resume();
    });
    watcher.observe(stage);
    return () => watcher.disconnect();
  }, section);

  document.addEventListener("astro:before-swap", () => ctx.revert(), { once: true });
};

onAstroPageLoad(initProjectsStory);
