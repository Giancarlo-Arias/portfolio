import { getRelativeLocaleUrl } from "astro:i18n";
import type { Locale, PageId } from "./types";

/** Ruta de cada página por idioma. Las páginas de error no tienen equivalente propio. */
const paths: Partial<Record<PageId, Record<Locale, string>>> = {
  home: { es: "", en: "" },
  projects: { es: "proyectos", en: "projects" },
  contact: { es: "contacto", en: "contact" },
  privacy: { es: "privacidad", en: "privacy" },
  desk: { es: "escritorio", en: "desk" },
};

export const pageUrl = (locale: Locale, page: PageId) => getRelativeLocaleUrl(locale, paths[page]?.[locale] ?? "");
export const isIndexable = (page: PageId) => page in paths;
export const indexablePages = Object.keys(paths) as PageId[];
