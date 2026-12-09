import type { Messages } from "./types";

const es = {
  site: {
    name: "Giancarlo Arias Dev",
    description: "Giancarlo Arias es ingeniero de sistemas y desarrollador de software. Creo experiencias web eficientes, accesibles y fáciles de usar."
  },
  navigation: { home: "Inicio", about: "Sobre mí", contact: "Contacto", whatsapp: "WhatsApp", language: "English", openMenu: "Abrir menú", closeMenu: "Cerrar menú", skipToContent: "Saltar al contenido" },
  home: {
    cineSkip: "Saltar recorrido", cineScroll: "Desliza", cineInterface: "Interfaz", cineServices: "APIs y servicios", cineData: "Datos e infraestructura", cineConnected: "Todo conectado", cineProjects: "Ver proyectos",
    title: "Inicio",
    description: "Bienvenido a Giancarlo Arias Dev, el sitio personal de Giancarlo Arias, desarrollador de software especializado en desarrollo web. Explora mi perfil y experiencia creando soluciones eficientes y fáciles de usar.",
    heroEyebrow: "Desarrollador de software",
    heroTagline: "Desarrollo software completo e integro IA en productos reales", heroMarqueeOne: "Software a la medida", heroMarqueeTwo: "De la idea a producción",    heroWords: ["Desarrollo", "software"], heroStackLabel: "Tecnologías", heroHeading: "Giancarlo Arias",
    heroIntro: "Ingeniero de Sistemas apasionado por el ciclo de vida completo del desarrollo de software, enfocado en crear soluciones robustas y escalables.",
    heroProjectsCta: "Ver proyectos", profileCta: "Ver perfil", whatsappCta: "WhatsApp", webDevelopment: "Desarrollo web",
    webParagraphOne: "Desarrollo soluciones web modernas con interfaces cuidadas, alto rendimiento y una implementación técnica sólida de principio a fin. Busco que cada proyecto mantenga el equilibrio entre diseño, velocidad, usabilidad y calidad.",
    webParagraphTwo: "Mi trabajo abarca experiencias frontend, integración de lógica backend cuando hace falta, buenas prácticas, SEO técnico y optimización para construir proyectos web completos, eficientes y bien estructurados.",
    profilePhotoAlt: "Foto de Giancarlo Arias", onlineStatus: "Disponible", contactMe: "Contactarme",
    aboutEyebrow: "Perfil profesional", aboutHeading: "Sobre mí",
    aboutSummary: "Desarrollo software con enfoque integral, priorizando estructura, escalabilidad y resultados reales en cada solución.",
    aboutParagraphOne: "Desarrollador Full Stack orientado a crear soluciones modernas con foco en escalabilidad, rendimiento y una arquitectura sólida.",
    aboutParagraphTwo: "Trabajo tanto en backend con .NET, APIs, Python y FastAPI, como en frontend con Astro, React, Next.js y TypeScript, construyendo experiencias dinámicas y bien estructuradas.",
    aboutParagraphThree: "También he desarrollado automatizaciones con n8n e integraciones con inteligencia artificial, además de optimizar sitios comerciales y proyectos en WordPress con mejoras reales en experiencia, rendimiento y posicionamiento.",
    softSkillsEyebrow: "Habilidades blandas", softSkillsHeading: "Perfil colaborativo y orientado a soluciones",
    softSkills: ["Autodidacta", "Trabajo en equipo", "Resolución de problemas", "Pensamiento analítico", "Comunicación efectiva"]
  },
  about: {
    statement: "Ingeniero de sistemas y desarrollador full stack.",
    lead: "Web, móvil, APIs e IA aplicada, desde el diseño hasta producción.",
    workTitle: "Lo que construyo",
    work: [
      { title: "Sitios web", kind: "Rendimiento y SEO", text: "Páginas rápidas, claras y preparadas para buscadores.", tags: ["Astro", "Next.js", "WordPress", "SEO", "GEO"] },
      { title: "Apps móviles", kind: "Android y iOS", text: "El mismo producto en el teléfono, conectado a sus datos.", tags: ["React Native", "Expo"] },
      { title: "Sistemas y APIs", kind: "Backend y datos", text: "Usuarios, datos y reglas del negocio en un solo lugar.", tags: [".NET", "Python", "PostgreSQL", "CI/CD"] },
      { title: "IA aplicada", kind: "Documentos y flujos", text: "Respuestas sobre documentos y automatización de tareas.", tags: ["LLM", "RAG", "FastAPI", "n8n"] },
    ],
    pathTitle: "Mi recorrido",
    path: [
      { when: "2024 – 2025", title: "FitPass", place: "Proyecto académico full stack", tags: ["Tiempo real", "OpenAI"] },
      { when: "2025", title: "Bachiller en Ingeniería en Sistemas", place: "Universidad Nacional de Costa Rica", tags: [] },
      { when: "2025 – hoy", title: "Desarrollador de software junior", place: "Design Soft S.A.", tags: ["Astro", "TypeScript", "WordPress", "PHP", "Pruebas antes de producción"] },
      { when: "2026", title: "Plataforma de aprendizaje con IA", place: "Proyecto personal", tags: ["Next.js", "FastAPI", "pgvector", "RAG"] },
    ],
    hello: "Hola, soy",
    name: "Giancarlo Arias",
    roles: ["ingeniero de sistemas", "desarrollador full stack", "quien construye tu idea"],
    meText: "Trabajo en backend y frontend: del modelo de datos a la interfaz que usa la gente.",
    meButton: "Escribirme",
    projectsLink: "Ver proyectos",
    contactText: "Construyamos tu software.",
    contactLead: "Cuéntame qué necesitas y definimos juntos el camino.",
    contactButton: "Hablemos",
    processTitle: "De la idea al lanzamiento, paso a paso.",
    process: [{ title: "Idea", text: "Entiendo tu negocio y lo que necesitas lograr." }, { title: "Diseño", text: "Defino la experiencia y la interfaz." }, { title: "Desarrollo", text: "Construyo el producto, del frontend al backend." }, { title: "Pruebas y seguridad", text: "Rápido, seguro y listo para buscadores." }, { title: "Lanzamiento", text: "En vivo, y sigo contigo después." }],
    followText: "Lanzar es solo el comienzo. *Sigo contigo después del lanzamiento*, mantengo tu producto *rápido, seguro y al día*, y te ayudo a *hacerlo crecer* con una estrategia pensada para tu negocio.",
    closingIdea: "¿Tienes una idea?", closingLead: "Vamos a", closingWords: ["diseñarla.", "construirla.", "lanzarla."], closingText: "Agenda una llamada gratis. Sin compromiso. Respondo en menos de 24 horas.",
  },
  projects: { title: "Proyectos", description: "Sitios web y software en los que ha trabajado Giancarlo Arias: qué es cada uno y qué incluye.", heading: "Proyectos", intro: "Qué es cada uno y qué incluye.", nav: "Ir a un proyecto", visit: "Abrir sitio", shot: "Captura de", back: "Volver al inicio", contact: "Hablemos" },
  contact: {
    title: "Contacto", description: "Ponte en contacto con Giancarlo Arias para conversar sobre desarrollo web, arquitectura de software y automatizaciones.",
    eyebrow: "Contacto", heading: "Hablemos de tu proyecto o de la próxima mejora para tu sitio.",
    intro: "Si necesitas una web mejor estructurada, apoyo en frontend, backend o automatizaciones, podemos revisarlo juntos y definir una ruta clara.",
    whatsappCta: "Escribirme por WhatsApp", homeCta: "Volver al inicio", channelEyebrow: "Canal principal",
    channelDescription: "Ideal para consultas, cotizaciones y seguimiento de ideas nuevas o mejoras para proyectos existentes.",
    focusLabel: "Enfoque", focusValue: "Sitios modernos, arquitectura limpia y experiencia de usuario sólida.",
    stackLabel: "Tecnologías", stackValue: "Astro, React, Next.js, .NET, Python, FastAPI y automatizaciones.",
    formEyebrow: "Correo directo", formHeading: "Cuéntame qué necesitas.", nameLabel: "Nombre", emailLabel: "Correo electrónico",
    messageLabel: "Mensaje", messagePlaceholder: "Cuéntame brevemente sobre tu proyecto, necesidad o idea.", submitLabel: "Enviar mensaje", sendingLabel: "Enviando…",
    successMessage: "Mensaje enviado. Te responderé pronto.", errorMessage: "No se pudo enviar el mensaje. Inténtalo de nuevo o escríbeme por WhatsApp."
  },
  notFound: { title: "404", description: "La página que buscas no existe o se ha movido.", heading: "Este deploy se hundió.", body: "La ruta no existe. Agarra un número y lánzalo al agua, o vuelve a tierra firme.", homeCta: "Volver al inicio", contactCta: "Reportar por contacto", hint: "Pasa el mouse por el agua, o saca un número y lánzalo de vuelta." },
  serverError: { title: "Error", description: "Ocurrió un error al cargar la página.", heading: "Algo falló de mi lado.", body: "La página no se pudo cargar. Intenta de nuevo en un momento o vuelve al inicio.", homeCta: "Volver al inicio", contactCta: "Ir a contacto", hint: "Pasa el mouse por el agua, o saca un número y lánzalo de vuelta." },
  privacy: {
    title: "Privacidad", description: "Qué datos recibe este sitio y para qué se usan.", heading: "Privacidad", updated: "Última actualización: diciembre de 2026",
    intro: "Este es un sitio personal. Solo recibe los datos que decides enviarme.",
    formNotice: "Uso estos datos solo para responderte.", formNoticeLink: "Ver privacidad",
    sections: [
      { title: "Qué datos recibo", body: "Si usas el formulario de contacto: tu nombre, tu correo electrónico y el mensaje que escribas." },
      { title: "Para qué los uso", body: "Únicamente para responderte y dar seguimiento a tu consulta. No los vendo ni los uso para publicidad." },
      { title: "Quién interviene", body: "El mensaje se envía por medio del servicio de correo Resend y el sitio está alojado en Vercel, que puede registrar datos técnicos como la dirección IP. Si me escribes por WhatsApp, aplican las condiciones de WhatsApp." },
      { title: "Cuánto se guardan", body: "El sitio no tiene base de datos. Tu mensaje queda en mi correo mientras sea necesario para atenderlo." },
      { title: "Cookies", body: "Este sitio no usa cookies de publicidad ni herramientas de analítica." },
      { title: "Tus derechos", body: "Puedes pedirme que consulte, corrija o elimine tus datos desde la página de contacto o por WhatsApp." },
    ],
  },
  desk: { card: "Escríbeme", signOne: "SOFTWARE + IA", signTwo: "DESARROLLADOR DE SOFTWARE", title: "Escritorio 3D", description: "Explora el portafolio de Giancarlo Arias en un escritorio 3D interactivo.", heading: "Mi escritorio", hint: "Toca el monitor, el tablero o la tarjeta.", enter: "Explorar en 3D", viewDesk: "Escritorio", viewProjects: "Proyectos", viewAbout: "Sobre mí", viewContact: "Contacto", previous: "Proyecto anterior", next: "Proyecto siguiente", open: "Abrir sitio", lite: "Versión ligera", loading: "Armando el escritorio…", unavailable: "Tu navegador no puede mostrar la escena 3D. Aquí tienes los proyectos.", contactText: "¿Tienes un proyecto en mente? Hablemos.", conceptNote: "Sitio de concepto, sin relación oficial con Suzuki." },
  footer: { copyright: "Astro, Tailwind y animaciones cuidadas.", home: "Inicio", about: "Sobre mí", contact: "Contacto", privacy: "Privacidad", projects: "Proyectos", tagline: "Software web y móvil, desde la idea hasta producción.", explore: "Explorar", reach: "Contacto", write: "Escribirme", top: "Volver arriba", rights: "Todos los derechos reservados." }
} satisfies Messages;

export default es;
