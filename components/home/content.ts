// All homepage text, links and image paths live here.
// Links set to "#" have no page behind them yet.

const img = "/rd/img";
const photo = `${img}/photos`;

export const brand = {
  name: "Rag Day 27",
  logo: `${img}/logo.svg`,
  symbol: `${img}/symbol.svg`,
  footerLogo: `${img}/logo-footer.svg`,
};

export const nav = [
  { label: "Our Story", href: "#" },
  {
    label: "The Event",
    href: "#",
    children: [
      { label: "About", href: "#" },
      { label: "Schedule", href: "#" },
      { label: "Committee", href: "#" },
    ],
  },
  { label: "Register", href: "/auth/sign-up" },
  { label: "Expenses", href: "#" },
];

export const donate = { label: "Join In", href: "#donate" };

export const headline = {
  lead: "One last",
  phrases: ["day together", "big memory", "batch party"],
  screenReader:
    "One last day together. One last big memory. One last batch party",
};

export const heroVideo = {
  label: "SSC 27, this one is ours",
  text: "15 December 2026. One batch, one day, and way too many memories. Rag Day 27 is where BCPSC’s SSC 27 goes out with a bang.",
  image: `${photo}/hero-video.jpg`,
  alt: "Students in signed Rag Day shirts playing football on the school field",
  videoUrl: "https://www.youtube.com/embed/NZ3sLupVh0Y",
};

export const heroPanels = [
  {
    label: "Grab your spot",
    heading: "No batchmate left behind",
    description:
      "Rag Day 27 is only for SSC 27 of BCPSC. Register, show up on 15 December, and make the day loud. It won’t be the same without you.",
    cta: { label: "Register Now", href: "/auth/sign-up" },
    image: `${photo}/school-courtyard.jpg`,
  },
  {
    label: "Follow the money",
    heading: "Every taka, out in the open",
    description:
      "No mystery math. No “trust me, bro”. See exactly where the Rag Day money goes: powered by our batch, open to our batch.",
    cta: { label: "See Expenses", href: "#" },
    image: `${photo}/school-gate-evening.jpg`,
  },
];

export const signup = {
  heroTitle: "The best Rag Day starts with you. Drop your email for updates.",
  footerTitle: "Don’t miss any Rag Day news",
  consent:
    "I'm okay with the Rag Day 27 team handling my info as explained in this",
  privacy: { label: "Privacy Notice", href: "#" },
  emailError: "Oops, that email doesn’t look right.",
  consentError: "Tick this box first, then we’re good to go.",
  // Nothing collects signups yet, so submitting shows the failure message.
  failed:
    "Email updates aren’t switched on yet, so this didn’t go through. Please check back soon.",
  button: "Sign Up",
};

export const pillars = [
  {
    headline: "One batch, one unforgettable day",
    link: { label: "Count me in", href: "#" },
  },
  {
    headline: "Money you can track, down to the last taka",
    link: { label: "Check the expenses", href: "#" },
  },
  {
    headline: "Made by SSC 27, for SSC 27",
    link: { label: "Meet the team", href: "#" },
  },
];

export const impact = {
  title: "By the Numbers",
  stats: [
    { value: "27", label: "Our SSC batch, one big squad" },
    { value: "15", label: "December 2026, save the date" },
    { value: "100%", label: "Of spending to be shown to the batch" },
  ],
};

export const force = { title: "Make it a day to remember." };

export const activationGroups = [
  [
    {
      category: "Registration",
      title: "Calling all of SSC 27: your Rag Day spot starts here",
      cta: { label: "Register now", href: "/auth/sign-up" },
      image: `${photo}/school-main-gate.jpg`,
    },
    {
      category: "Your money, your business",
      title: "Open expenses so the whole batch knows what was bought and why",
      cta: { label: "Follow the money", href: "#" },
      image: `${photo}/school-batch-gathering.jpg`,
    },
    {
      category: "Schedule",
      title: "15 December 2026: the full day plan is coming soon",
      cta: { label: "Peek at the plan", href: "#" },
      image: `${photo}/school-auditorium.jpg`,
    },
  ],
  [
    {
      category: "Memories",
      title:
        "Old photos, inside jokes and classroom legends deserve one last spotlight",
      cta: { label: "Relive the good times", href: "#" },
      image: `${photo}/school-corridor.jpg`,
    },
  ],
];

export const spotlight = {
  title: "Meet the Crew",
  people: [
    {
      role: "Organising Team",
      name: "Name coming soon",
      text: "The planners. They turn “we should totally do this” into an actual event, one checklist at a time.",
      image: `${photo}/school-courtyard.jpg`,
      alt: "Courtyard and staircases inside the school building",
    },
    {
      role: "Finance Team",
      name: "Name coming soon",
      text: "The keepers of the cash. Their job: collect it, spend it wisely, and show everyone exactly where it went.",
      image: `${photo}/school-gate-evening.jpg`,
      alt: "School entrance gate under an evening sky",
    },
    {
      role: "Creative Team",
      name: "Name coming soon",
      text: "The vibe makers. Designs, decorations and all the little things that make the day look as good as it feels.",
      image: `${photo}/school-group-display.jpg`,
      alt: "Students performing a group display at the school sports day",
    },
  ],
};

export const featured = {
  title: "Join Rag Day 27",
  text: "School days end, but this one stays with us. Register, bring your energy, and help SSC 27 write its best chapter yet on 15 December 2026.",
  button: { label: "Register now", href: "/auth/sign-up" },
  image: `${photo}/school-gate-evening.jpg`,
  alt: "School entrance gate under an evening sky",
};

export const footer = {
  internal: [
    { label: "About Rag Day", href: "#" },
    { label: "Expense Report", href: "#" },
    { label: "Schedule", href: "#" },
    { label: "Committee", href: "#" },
  ],
  external: [
    { label: "Contact", href: "#" },
    { label: "Privacy", href: "#" },
    { label: "Cookies", href: "#" },
    { label: "Terms", href: "#" },
    { label: "Batch guidelines", href: "#" },
  ],
  languageLabel: "Language",
  languages: [
    ["de", "Deutsch"],
    ["en", "English"],
    ["es", "Español"],
    ["fr", "Français"],
    ["fy-NL", "Frysk"],
    ["sw", "Kiswahili"],
    ["nl", "Nederlands"],
    ["pl", "Polski"],
    ["pt-BR", "Português"],
  ],
  legal: "Rag Day 27 is brought to you by the SSC 27 batch of",
  parent: { label: "Bogura Cantonment Public School & College", href: "#" },
  licenseLead: ". See you on",
  license: { label: "15 December 2026", href: "#" },
  social: [
    { label: "Bluesky", icon: "bluesky", href: "#" },
    { label: "Instagram", icon: "instagram", href: "#" },
    { label: "LinkedIn", icon: "linkedin", href: "#" },
    { label: "Spotify", icon: "spotify", href: "#" },
    { label: "TikTok", icon: "tiktok", href: "#" },
  ],
};
