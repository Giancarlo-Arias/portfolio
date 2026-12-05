export const HERO_TOKENS = ".NET{}SQL<API/>React;Astro()=>FastAPI[]Docker";

type HeroSample = { x: number; y: number; r: number; g: number; b: number; light: number; char: string };

/** Muestrea el retrato recortado y descarta el fondo transparente. */
export function sampleHero(image: HTMLImageElement, columns: number, rows: number): HeroSample[] | null {
  const sample = document.createElement("canvas");
  sample.width = columns;
  sample.height = rows;
  const source = sample.getContext("2d", { willReadFrequently: true });
  if (!source) return null;
  source.imageSmoothingQuality = "high";
  source.drawImage(image, 0, 0, columns, rows);
  const pixels = source.getImageData(0, 0, columns, rows).data;
  const cells: HeroSample[] = [];
  let token = 0;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const index = (y * columns + x) * 4;
      const r = pixels[index], g = pixels[index + 1], b = pixels[index + 2];
      const light = (r * 0.2126 + g * 0.7152 + b * 0.0722) / 255;
      if (pixels[index + 3] < 140) continue;
      cells.push({ x, y, r, g, b, light, char: HERO_TOKENS[token++ % HERO_TOKENS.length] });
    }
  }
  return cells;
}
