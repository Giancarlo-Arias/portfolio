import jimny from "../assets/images/suzuki-jimny-site.webp";
import jimnyPoster from "../assets/images/suzuki-jimny-poster.webp";
import jimnyVideo from "../assets/video/suzuki-jimny.mp4";
import alpha from "../assets/images/taller-alpha-poster.webp";
import alphaVideo from "../assets/video/taller-alpha.mp4";
import alphaPanel from "../assets/images/taller-alpha-dashboard.webp";
import alphaKanban from "../assets/images/taller-alpha-kanban.webp";
import restaurants from "../assets/images/pos-restaurantes-poster.webp";
import restaurantsVideo from "../assets/video/pos-restaurantes.mp4";
import restaurantsStock from "../assets/images/pos-restaurantes-inventario.webp";
import restaurantsPhone from "../assets/images/pos-restaurantes-movil.webp";
import posmovi from "../assets/images/posmovi-site.webp";
import posmoviDesk from "../assets/images/posmovi-pos.webp";
import posmoviPhone from "../assets/images/posmovi-movil.webp";
import studyai from "../assets/images/studyai-poster.webp";
import studyaiPhone from "../assets/images/studyai-movil-claro.webp";
import studyaiReview from "../assets/images/studyai-revision.webp";
import type { Localized } from "../i18n/types";

export type ProjectGroup = "sites" | "wip";

export interface Project {
  slug: string;
  name: string;
  /** Solo si el nombre cambia según el idioma. */
  localName?: Localized<string>;
  group: ProjectGroup;
  type: Localized<string>;
  description: Localized<string>;
  highlights: Localized<string[]>;
  alt: Localized<string>;
  stack?: string;
  href?: string;
  /** Sin captura todavía: se dibuja una vista provisional. */
  image?: ImageMetadata;
  still?: boolean;
  video?: string;
  videoPoster?: ImageMetadata;
  recording?: string;
  shots: ImageMetadata[];
}

export const groupLabels: Localized<Record<ProjectGroup, string>> = {
  es: { sites: "Sitios web", wip: "En desarrollo" },
  en: { sites: "Websites", wip: "In development" },
};

/* El orden manda: primero todos los sitios y después lo que está en desarrollo. */
export const projects: Project[] = [
  {
    slug: "suzuki-jimny", name: "Suzuki Jimny", group: "sites",
    type: { es: "Sitio de concepto", en: "Concept site" },
    description: { es: "Colores, versiones y ficha técnica. Proyecto de portafolio, sin relación oficial con Suzuki.", en: "Colors, versions and specs. Portfolio project, not officially affiliated with Suzuki." },
    highlights: { es: ["Portada con video", "Selección de colores y versiones", "Ficha técnica de 3 y 5 puertas"], en: ["Video cover", "Color and version selection", "Specs for 3 and 5 doors"] },
    alt: { es: "Vista del sitio de concepto Suzuki Jimny", en: "Suzuki Jimny concept site preview" },
    href: "https://jimny-web.vercel.app/", image: jimny, video: jimnyVideo, videoPoster: jimnyPoster, shots: [jimnyPoster],
  },
  {
    slug: "taller-alpha", name: "Taller Alpha", group: "sites",
    type: { es: "Software para talleres", en: "Workshop software" },
    description: { es: "Órdenes, operación e inventario para talleres automotrices.", en: "Orders, operations, and inventory for automotive workshops." },
    highlights: { es: ["Órdenes en un tablero con columnas configurables", "Panel de ventas, cuentas por cobrar y por pagar", "Órdenes por correo, WhatsApp y PDF"], en: ["Orders on a board with configurable columns", "Sales, receivables and payables dashboard", "Orders by email, WhatsApp and PDF"] },
    alt: { es: "Vista del sitio de Taller Alpha", en: "Taller Alpha website preview" },
    href: "https://talleralpha.com/", image: alpha, recording: alphaVideo, shots: [alphaPanel, alphaKanban],
  },
  {
    slug: "pos-restaurantes", name: "POS Restaurantes", group: "sites",
    type: { es: "Software gastronómico", en: "Restaurant software" },
    description: { es: "Ventas, inventario y operación conectados para restaurantes.", en: "Connected sales, inventory, and operations for restaurants." },
    highlights: { es: ["Inventario con existencias, mínimos, costo y precio", "Productos desde el teléfono, con escáner", "Ventas y operación en un mismo sistema"], en: ["Inventory with stock, minimums, cost and price", "Products from the phone, with scanner", "Sales and operations in one system"] },
    alt: { es: "Vista del sitio de POS Restaurantes", en: "POS Restaurantes website preview" },
    href: "https://posrestaurantes.com/", image: restaurants, recording: restaurantsVideo, shots: [restaurantsStock, restaurantsPhone],
  },
  {
    slug: "posmovi", name: "Posmovi", group: "sites",
    type: { es: "Punto de venta", en: "Point of sale" },
    description: { es: "Cobros y gestión comercial para distintos negocios.", en: "Payments and commercial management for different businesses." },
    highlights: { es: ["Caja con catálogo visual de productos", "Facturación desde computadora o teléfono", "Varias facturas abiertas a la vez"], en: ["Checkout with a visual product catalog", "Billing from computer or phone", "Several open invoices at once"] },
    alt: { es: "Vista del sitio de Posmovi", en: "Posmovi website preview" },
    href: "https://posmovi.com/", image: posmovi, shots: [posmoviDesk, posmoviPhone],
  },
  {
    slug: "study-ai", name: "Study AI", group: "wip",
    type: { es: "Web y móvil", en: "Web and mobile" },
    description: { es: "Subes un PDF y la IA arma el cuestionario y te explica cada respuesta.", en: "Upload a PDF and AI builds the quiz and explains every answer." },
    highlights: { es: ["Cuestionarios generados a partir de tus documentos", "Dificultad y cantidad de preguntas a elegir", "Explicación de cada respuesta", "Historial de rendimiento y logros"], en: ["Quizzes generated from your documents", "Choose difficulty and number of questions", "An explanation for every answer", "Performance history and achievements"] },
    alt: { es: "Panel web y app móvil de Study AI", en: "Study AI web dashboard and mobile app" },
    stack: "Next.js · FastAPI · pgvector · RAG · React Native",
    image: studyai, still: true, shots: [studyaiReview, studyaiPhone],
  },
  {
    slug: "software-restaurantes", name: "Software para Restaurantes", group: "wip",
    localName: { es: "Software para Restaurantes", en: "Restaurant Software" },
    type: { es: "Sistema de gestión", en: "Management system" },
    description: { es: "Software de gestión para restaurantes, actualmente en desarrollo.", en: "Management software for restaurants, currently in development." },
    highlights: { es: [], en: [] },
    alt: { es: "Software para Restaurantes, en desarrollo", en: "Restaurant Software, in development" },
    shots: [],
  },
];
