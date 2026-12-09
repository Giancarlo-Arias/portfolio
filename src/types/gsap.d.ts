

declare namespace gsap.core {
  interface Tween {
    resetTo(property: string, value: number | string, start?: number | string, startIsRelative?: boolean): this;
  }
}
