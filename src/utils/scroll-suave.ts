/**
 * Desplazamiento con inercia para la rueda del mouse: la página avanza hacia el destino
 * de forma gradual en lugar de saltar. No toca el tacto, el teclado ni la barra lateral,
 * y se desactiva con movimiento reducido.
 */
const AVANCE = 1; // Fracción del giro de la rueda que se recorre.
const SUAVIDAD = 12; // Cuanto menor, más larga la inercia.

const movimientoReducido = window.matchMedia("(prefers-reduced-motion: reduce)");
let destino = 0;
let actual = 0;
let escrito = 0;
let cuadro = 0;
let anterior = 0;

const detener = () => {
  cancelAnimationFrame(cuadro);
  cuadro = 0;
  anterior = 0;
};

const paso = (ahora: number) => {
  // Si otra cosa movió la página (barra lateral, ancla, navegación), se le cede el control.
  if (anterior && Math.abs(window.scrollY - escrito) > 2) return detener();
  const dt = anterior ? Math.min((ahora - anterior) / 1000, .05) : 1 / 60;
  anterior = ahora;
  actual += (destino - actual) * (1 - Math.exp(-SUAVIDAD * dt));
  const llego = Math.abs(destino - actual) < .5;
  window.scrollTo({ top: llego ? destino : actual, behavior: "instant" });
  escrito = window.scrollY;
  if (llego) return detener();
  cuadro = requestAnimationFrame(paso);
};

/** Indica si algún contenedor bajo el puntero puede desplazarse por sí mismo. */
const tieneDesplazamientoPropio = (origen: EventTarget | null, delta: number) => {
  let nodo = origen instanceof Element ? origen : null;
  while (nodo && nodo !== document.body && nodo !== document.documentElement) {
    if (nodo.scrollHeight > nodo.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(nodo).overflowY)) {
      const quedaArriba = nodo.scrollTop > 0;
      const quedaAbajo = nodo.scrollTop + nodo.clientHeight < nodo.scrollHeight - 1;
      if (delta < 0 ? quedaArriba : quedaAbajo) return true;
    }
    nodo = nodo.parentElement;
  }
  return false;
};

window.addEventListener("wheel", (event) => {
  if (movimientoReducido.matches || event.defaultPrevented || event.ctrlKey) return;
  if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
  // El panel táctil ya trae su propia inercia (pasos pequeños): suavizarlo encima lo traba.
  if (!cuadro && event.deltaMode === 0 && Math.abs(event.deltaY) < 50) return;
  // La intro y el menú bloquean el desplazamiento de la página.
  if (document.body.style.overflow === "hidden" || document.documentElement.dataset.intro === "play") return;
  if (tieneDesplazamientoPropio(event.target, event.deltaY)) return;
  event.preventDefault();
  const unidad = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
  if (!cuadro) destino = actual = escrito = window.scrollY;
  const maximo = document.documentElement.scrollHeight - window.innerHeight;
  destino = Math.max(0, Math.min(maximo, destino + event.deltaY * unidad * AVANCE));
  if (!cuadro) cuadro = requestAnimationFrame(paso);
}, { passive: false });

window.addEventListener("keydown", detener);
window.addEventListener("pointerdown", detener);
document.addEventListener("astro:before-swap", detener);
