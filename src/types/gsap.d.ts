// GSAP acepta valores con unidad (por ejemplo "50%") en resetTo() en tiempo de ejecución,
// pero sus tipos oficiales solo declaran number. Esta sobrecarga lo refleja sin casts.
declare namespace gsap.core {
  interface Tween {
    resetTo(property: string, value: number | string, start?: number | string, startIsRelative?: boolean): this;
  }
}
