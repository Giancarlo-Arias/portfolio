import type { Messages } from "./types";

const en = {
  site: {
    name: "Giancarlo Arias Dev",
    description: "Giancarlo Arias is a systems engineer and software developer building efficient, accessible, and easy-to-use web experiences."
  },
  navigation: { home: "Home", about: "About", contact: "Contact", whatsapp: "WhatsApp", language: "Español", openMenu: "Open menu", closeMenu: "Close menu", skipToContent: "Skip to content" },
  home: {
    cineSkip: "Skip tour", cineScroll: "Scroll", cineInterface: "Interface", cineServices: "APIs and services", cineData: "Data and infrastructure", cineConnected: "Everything connected", cineProjects: "See projects",
    title: "Home",
    description: "Welcome to Giancarlo Arias Dev, the personal website of Giancarlo Arias, a software developer focused on web development. Explore my profile and experience building efficient, easy-to-use solutions.",
    heroEyebrow: "Software developer",
    heroTagline: "I build full software and put AI to work in real products", heroMarqueeOne: "Custom software", heroMarqueeTwo: "From idea to production",    heroWords: ["Software", "developer"], heroStackLabel: "Technologies", heroHeading: "Giancarlo Arias",
    heroIntro: "Systems engineer passionate about the full software development lifecycle, focused on building robust and scalable solutions.",
    heroProjectsCta: "View projects", profileCta: "View profile", whatsappCta: "WhatsApp", webDevelopment: "Web development",
    webParagraphOne: "I build modern web solutions with thoughtful interfaces, strong performance, and solid technical implementation from start to finish. I aim to balance design, speed, usability, and quality in every project.",
    webParagraphTwo: "My work spans frontend experiences, backend logic and integrations when needed, best practices, technical SEO, and optimization to deliver complete, efficient, well-structured websites.",
    profilePhotoAlt: "Photo of Giancarlo Arias", onlineStatus: "Available", contactMe: "Get in touch",
    aboutEyebrow: "Professional profile", aboutHeading: "About me",
    aboutSummary: "I take a holistic approach to software development, prioritizing structure, scalability, and practical results in every solution.",
    aboutParagraphOne: "Full-stack developer focused on building modern solutions with an emphasis on scalability, performance, and sound architecture.",
    aboutParagraphTwo: "I work on backend systems with .NET, APIs, Python, and FastAPI, as well as frontend applications with Astro, React, Next.js, and TypeScript, creating dynamic and well-structured experiences.",
    aboutParagraphThree: "I have also built n8n automations and AI integrations, and optimized business websites and WordPress projects to improve user experience, performance, and search rankings.",
    softSkillsEyebrow: "People skills", softSkillsHeading: "Collaborative and solution-focused",
    softSkills: ["Self-directed learner", "Teamwork", "Problem-solving", "Analytical thinking", "Effective communication"]
  },
  about: {
    statement: "Systems engineer and full stack developer.",
    lead: "Web, mobile, APIs and applied AI, from design to production.",
    workTitle: "What I build",
    work: [
      { title: "Websites", kind: "Performance and SEO", text: "Fast, clear pages that are ready for search engines.", tags: ["Astro", "Next.js", "WordPress", "SEO", "GEO"] },
      { title: "Mobile apps", kind: "Android and iOS", text: "The same product on the phone, connected to its data.", tags: ["React Native", "Expo"] },
      { title: "Systems and APIs", kind: "Backend and data", text: "Users, data and business rules in one place.", tags: [".NET", "Python", "PostgreSQL", "CI/CD"] },
      { title: "Applied AI", kind: "Documents and flows", text: "Answers over documents and task automation.", tags: ["LLM", "RAG", "FastAPI", "n8n"] },
    ],
    pathTitle: "My path",
    path: [
      { when: "2024 – 2025", title: "FitPass", place: "Full stack academic project", tags: ["Real time", "OpenAI"] },
      { when: "2025", title: "BSc in Information Systems Engineering", place: "Universidad Nacional de Costa Rica", tags: [] },
      { when: "2025 – today", title: "Junior software developer", place: "Design Soft S.A.", tags: ["Astro", "TypeScript", "WordPress", "PHP", "Pre-release testing"] },
      { when: "2026", title: "AI learning platform", place: "Personal project", tags: ["Next.js", "FastAPI", "pgvector", "RAG"] },
    ],
    hello: "Hi, I’m",
    name: "Giancarlo Arias",
    roles: ["a systems engineer", "a full stack developer", "the one who builds your idea"],
    meText: "I work on backend and frontend: from the data model to the interface people use.",
    meButton: "Write to me",
    projectsLink: "See projects",
    contactText: "Let’s build your software.",
    contactLead: "Tell me what you need and we’ll define the path together.",
    contactButton: "Let’s talk",
    processTitle: "From idea to launch, step by step.",
    process: [{ title: "Idea", text: "I understand your business and what you need to achieve." }, { title: "Design", text: "I define the experience and the interface." }, { title: "Development", text: "I build the product, from frontend to backend." }, { title: "Testing and security", text: "Fast, safe and search-ready." }, { title: "Launch", text: "Live, and I stay with you afterwards." }],
    followText: "Launching is just the beginning. *I stay with you after launch*, keep your product *fast, safe and up to date*, and help you *grow it* with a strategy built for your business.",
    closingIdea: "Have an idea?", closingLead: "Let's", closingWords: ["design it.", "build it.", "launch it."], closingText: "Book a free discovery call. No commitment. I reply within 24 hours.",
  },
  projects: { title: "Projects", description: "Websites and software Giancarlo Arias has worked on: what each one is and what it includes.", heading: "Projects", intro: "What each one is and what it includes.", nav: "Jump to a project", visit: "Open website", shot: "Screenshot of", back: "Back home", contact: "Let’s talk" },
  contact: {
    title: "Contact", description: "Get in touch with Giancarlo Arias to discuss web development, software architecture, and automation.",
    eyebrow: "Contact", heading: "Let’s talk about your project or the next improvement to your website.",
    intro: "If you need a better-structured website or support with frontend, backend, or automation, we can review it together and map out a clear plan.",
    whatsappCta: "Message me on WhatsApp", homeCta: "Back to home", channelEyebrow: "Main contact channel",
    channelDescription: "For questions, quotes, and follow-up on new ideas or improvements to existing projects.",
    focusLabel: "Focus", focusValue: "Modern websites, clean architecture, and a strong user experience.",
    stackLabel: "Tech stack", stackValue: "Astro, React, Next.js, .NET, Python, FastAPI, and automation.",
    formEyebrow: "Direct email", formHeading: "Tell me what you need.", nameLabel: "Name", emailLabel: "Email",
    messageLabel: "Message", messagePlaceholder: "Briefly tell me about your project, need, or idea.", submitLabel: "Send message", sendingLabel: "Sending…",
    successMessage: "Message sent. I’ll get back to you soon.", errorMessage: "The message could not be sent. Please try again or contact me on WhatsApp."
  },
  notFound: { title: "404", description: "The page you are looking for does not exist or has moved.", heading: "This deploy sank.", body: "That route does not exist. Grab a digit and toss it back in, or head back to dry land.", homeCta: "Back to home", contactCta: "Report it via contact", hint: "Run your mouse through the water, or pull a number out and throw it back." },
  serverError: { title: "Error", description: "Something went wrong while loading the page.", heading: "Something broke on my end.", body: "The page could not be loaded. Try again in a moment or head back home.", homeCta: "Back to home", contactCta: "Go to contact", hint: "Run your mouse through the water, or pull a number out and throw it back." },
  privacy: {
    title: "Privacy", description: "What data this site receives and what it is used for.", heading: "Privacy", updated: "Last updated: December 2026",
    intro: "This is a personal site. It only receives the data you choose to send me.",
    formNotice: "I use this data only to reply to you.", formNoticeLink: "Read privacy notes",
    sections: [
      { title: "What I receive", body: "If you use the contact form: your name, your email address and the message you write." },
      { title: "What I use it for", body: "Only to reply and follow up on your enquiry. I do not sell it or use it for advertising." },
      { title: "Who is involved", body: "The message is sent through the Resend email service and the site is hosted on Vercel, which may log technical data such as your IP address. If you write on WhatsApp, WhatsApp’s terms apply." },
      { title: "How long it is kept", body: "The site has no database. Your message stays in my inbox for as long as it is needed to handle it." },
      { title: "Cookies", body: "This site does not use advertising cookies or analytics tools." },
      { title: "Your rights", body: "You can ask me to access, correct or delete your data through the contact page or WhatsApp." },
    ],
  },
  desk: { card: "Message me", signOne: "SOFTWARE + AI", signTwo: "SOFTWARE DEVELOPER", title: "3D desk", description: "Explore Giancarlo Arias’ portfolio on an interactive 3D desk.", heading: "My desk", hint: "Tap the monitor, the pegboard or the card.", enter: "Explore in 3D", viewDesk: "Desk", viewProjects: "Projects", viewAbout: "About", viewContact: "Contact", previous: "Previous project", next: "Next project", open: "Open website", lite: "Lite version", loading: "Setting up the desk…", unavailable: "Your browser cannot show the 3D scene. Here are the projects.", contactText: "Have a project in mind? Let’s talk.", conceptNote: "Concept site, not officially affiliated with Suzuki." },
  footer: { copyright: "Astro, Tailwind, and carefully crafted animations.", home: "Home", about: "About", contact: "Contact", privacy: "Privacy", projects: "Projects", tagline: "Web and mobile software, from the idea to production.", explore: "Explore", reach: "Contact", write: "Write to me", top: "Back to top", rights: "All rights reserved." }
} satisfies Messages;

export default en;
