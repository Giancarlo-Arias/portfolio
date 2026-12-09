import { initTiraGL } from "./tira-gl";

﻿/** Anima la cinta decorativa y devuelve una función para liberar sus recursos. */
export function initTira(root: HTMLElement): () => void {
  let limpiarDOM: (() => void) | null = iniciarRespaldo(root);
  let destruido = false;
  const alPreparar = () => {
    if (destruido) return;
    limpiarDOM?.();
    limpiarDOM = null;
    root.dataset.gl = "";
  };
  const alFallar = () => {
    delete root.dataset.gl;
    if (!destruido && !limpiarDOM) limpiarDOM = iniciarRespaldo(root);
  };
  root.addEventListener("tira-gl-lista", alPreparar);
  root.addEventListener("tira-gl-error", alFallar);
  const limpiarGL = initTiraGL(root);
  return () => {
    destruido = true;
    limpiarGL?.();
    limpiarDOM?.();
    delete root.dataset.gl;
    root.removeEventListener("tira-gl-lista", alPreparar);
    root.removeEventListener("tira-gl-error", alFallar);
  };
}

function iniciarRespaldo(root: HTMLElement): () => void {
  const visor = root.querySelector<HTMLElement>(".visor");
  const carril = root.querySelector<HTMLElement>(".carril");
  const losetas = Array.from(root.querySelectorAll<HTMLElement>(".loseta"));
  const primeraDuplicada = losetas[losetas.length / 2];
  if (!visor || !carril || !losetas[0] || !primeraDuplicada || losetas.length % 2 !== 0) {
    return () => {};
  }

  const movimientoReducido = window.matchMedia("(prefers-reduced-motion: reduce)");
  let centros: number[] = [];
  let anchoVisor = 0;
  let anchoTanda = 0;
  let curvatura = 1;
  let desplazamiento = 0;
  let cuadro = 0;
  let instanteAnterior: number | null = null;
  let visible = false;
  let destruido = false;

  const detener = () => {
    if (cuadro) window.cancelAnimationFrame(cuadro);
    cuadro = 0;
    instanteAnterior = null;
  };

  const limpiarEstilos = () => {
    carril.style.removeProperty("transform");
    losetas.forEach((loseta) => {
      loseta.style.removeProperty("transform");
      loseta.style.removeProperty("filter");
      loseta.style.removeProperty("opacity");
    });
  };

  const medir = () => {
    // offsetLeft no incluye las transformaciones aplicadas por la animación.
    const origen = root.getBoundingClientRect().left - visor.getBoundingClientRect().left;
    anchoVisor = visor.clientWidth;
    anchoTanda = primeraDuplicada.offsetLeft - losetas[0].offsetLeft;
    curvatura = window.innerWidth < 768 ? 0.5 : 1;
    centros = losetas.map((loseta) => origen + loseta.offsetLeft + loseta.offsetWidth / 2);
    if (anchoTanda > 0) desplazamiento %= anchoTanda;
  };

  const animar = (instante: number) => {
    cuadro = 0;
    if (destruido || !visible || movimientoReducido.matches) return;
    if (instanteAnterior !== null && anchoTanda > 0) {
      desplazamiento = (desplazamiento + (instante - instanteAnterior) * 45 / 1000) % anchoTanda;
    }
    instanteAnterior = instante;
    carril.style.transform = `translate3d(${-desplazamiento}px, 0, 0)`;
    if (anchoVisor > 0) {
      losetas.forEach((loseta, indice) => {
        const u = Math.max(-1, Math.min(1, (centros[indice] - desplazamiento - anchoVisor / 2) / (anchoVisor / 2)));
        const intensidad = Math.abs(u) ** 3 * curvatura;
        const desenfoque = Math.round(6 * intensidad * 2) / 2;
        loseta.style.transform = `scaleY(${1 + 0.55 * intensidad}) rotateY(${u * -28 * curvatura}deg)`;
        loseta.style.filter = desenfoque > 0.5 ? `blur(${desenfoque}px)` : "none";
        loseta.style.opacity = String(1 - 0.55 * intensidad);
      });
    }
    cuadro = window.requestAnimationFrame(animar);
  };

  const iniciar = () => {
    if (!destruido && visible && !movimientoReducido.matches && !cuadro) {
      cuadro = window.requestAnimationFrame(animar);
    }
  };

  const alCambiarMovimiento = () => {
    if (movimientoReducido.matches) {
      detener();
      desplazamiento = 0;
      limpiarEstilos();
    } else {
      medir();
      iniciar();
    }
  };

  const redimension = new ResizeObserver(medir);
  redimension.observe(visor);
  redimension.observe(carril);
  losetas.forEach((loseta) => redimension.observe(loseta));
  const interseccion = new IntersectionObserver((entradas) => {
    visible = entradas.some((entrada) => entrada.isIntersecting);
    if (visible) iniciar();
    else detener();
  });
  interseccion.observe(root);
  window.addEventListener("resize", medir);
  movimientoReducido.addEventListener("change", alCambiarMovimiento);
  medir();

  return () => {
    destruido = true;
    detener();
    redimension.disconnect();
    interseccion.disconnect();
    window.removeEventListener("resize", medir);
    movimientoReducido.removeEventListener("change", alCambiarMovimiento);
    limpiarEstilos();
  };
}
