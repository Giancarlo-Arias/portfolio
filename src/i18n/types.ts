export type Locale = "es" | "en";
export type PageId = "home" | "projects" | "contact" | "privacy" | "desk" | "notFound" | "serverError";
export type Localized<T> = Record<Locale, T>;

export interface Messages {
  site: { name: string; description: string };
  navigation: { home: string; about: string; contact: string; whatsapp: string; language: string; openMenu: string; closeMenu: string; skipToContent: string };
  home: {
    cineSkip: string; cineScroll: string; cineInterface: string; cineServices: string; cineData: string; cineConnected: string; cineProjects: string;
    title: string; description: string; heroProjectsCta: string; heroEyebrow: string; heroHeading: string; heroWords: [string, string]; heroStackLabel: string;
    heroIntro: string; heroTagline: string; heroMarqueeOne: string; heroMarqueeTwo: string; profileCta: string; whatsappCta: string; webDevelopment: string;
    webParagraphOne: string; webParagraphTwo: string; profilePhotoAlt: string;
    onlineStatus: string; contactMe: string; aboutEyebrow: string; aboutHeading: string;
    aboutSummary: string; aboutParagraphOne: string; aboutParagraphTwo: string;
    aboutParagraphThree: string; softSkillsEyebrow: string; softSkillsHeading: string;
    softSkills: [string, string, string, string, string];
  };
  about: {
    statement: string; lead: string; workTitle: string; work: { title: string; kind: string; text: string; tags: string[] }[];
    hello: string; name: string; roles: string[]; meText: string; meButton: string; projectsLink: string;
    pathTitle: string; path: { when: string; title: string; place: string; tags: string[] }[];
    contactText: string; contactLead: string; contactButton: string;
    processTitle: string; process: { title: string; text: string }[]; followText: string;
    closingIdea: string; closingLead: string; closingWords: string[]; closingText: string;
  };
  projects: { title: string; description: string; heading: string; intro: string; nav: string; visit: string; shot: string; back: string; contact: string };
  contact: {
    title: string; description: string; eyebrow: string; heading: string; intro: string;
    whatsappCta: string; homeCta: string; channelEyebrow: string; channelDescription: string;
    focusLabel: string; focusValue: string; stackLabel: string; stackValue: string;
    formEyebrow: string; formHeading: string; nameLabel: string; emailLabel: string;
    messageLabel: string; messagePlaceholder: string; submitLabel: string; sendingLabel: string;
    successMessage: string; errorMessage: string;
  };
  notFound: { title: string; description: string; heading: string; body: string; homeCta: string; contactCta: string; hint: string };
  serverError: { title: string; description: string; heading: string; body: string; homeCta: string; contactCta: string; hint: string };
  privacy: { title: string; description: string; heading: string; updated: string; intro: string; formNotice: string; formNoticeLink: string; sections: { title: string; body: string }[] };
  desk: { card: string; signOne: string; signTwo: string; title: string; description: string; heading: string; hint: string; enter: string; viewDesk: string; viewProjects: string; viewAbout: string; viewContact: string; previous: string; next: string; open: string; lite: string; loading: string; unavailable: string; contactText: string; conceptNote: string };
  footer: { copyright: string; home: string; about: string; contact: string; privacy: string; projects: string; tagline: string; explore: string; reach: string; write: string; top: string; rights: string };
}
