// All homepage text, links and image paths live here.
// Links set to "#" have no page behind them yet.

const img = "/rd/img";
const photo = `${img}/photos`;

export const brand = {
  name: "RAGDAY 27",
  // The number after ?v= gives browsers and Cloudflare a fresh address.
  logo: `${img}/logo-ragday27.svg?v=2`,
  footerLogo: `${img}/logo-ragday27-footer.svg?v=2`,
};

type NavLink = { label: string; href: string };

// An item with children opens as a dropdown.
export const nav: (NavLink & { children?: NavLink[] })[] = [
  { label: "Register", href: "/join#join-form" },
  { label: "Gallery", href: "/gallery" },
  { label: "Expenses", href: "/expenses" },
  { label: "Student login", href: "/student/login" },
];

// The header and footer button. A visitor who is not logged in is sent to the
// student login from there.
export const donate = { label: "Upload Image", href: "/student" };

export const headline = {
  lead: "One last",
  phrases: ["day together", "big memory", "batch party"],
  screenReader:
    "One last day together. One last big memory. One last batch party",
};

export const heroVideo = {
  label: "SSC 27, this one is ours",
  text: "23 December 2026. One batch, one day, and way too many memories. Rag Day 27 is where BCPSC’s SSC 27 goes out with a bang.",
  image: `${photo}/hero-video-mwbk54xoydq.jpg`,
  alt: "Thumbnail for the Rag Day 27 video",
  videoUrl: "https://www.youtube.com/embed/MwBk54XOyDQ",
};

export const heroPanels = [
  {
    label: "Grab your spot",
    heading: "No batchmate left behind",
    description:
      "Rag Day 27 is only for SSC 27 of BCPSC. Register, show up on 23 December, and make the day loud. It won’t be the same without you.",
    cta: { label: "Register Now", href: "/join#join-form" },
    image: `${photo}/school-courtyard.jpg`,
  },
  {
    label: "Follow the money",
    heading: "Every taka, out in the open",
    description:
      "No mystery math. No “trust me, bro”. See exactly where the Rag Day money goes: powered by our batch, open to our batch.",
    cta: { label: "See Expenses", href: "/expenses" },
    image: `${photo}/school-gate-evening.jpg`,
  },
];

export const signup = {
  heroTitle: "The best Rag Day starts with you. Drop your email for updates.",
  footerTitle: "Don’t miss any Rag Day news",
  consent:
    "I'm okay with the Rag Day 27 team handling my info.",
  privacy: { label: "", href: "#" },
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
    link: { label: "Include me", href: "/join#join-form" },
  },
  {
    headline: "Money you can track, down to the last taka",
    link: { label: "Check the expenses", href: "/expenses" },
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
    { value: "23", label: "December 2026, save the date" },
    { value: "100%", label: "Of spending to be shown to the batch" },
  ],
};

export const force = { title: "Make it a day to remember." };

export const activationGroups = [
  [
    {
      category: "Registration",
      title: "Calling all of SSC 27: your Rag Day spot starts here",
      cta: { label: "Register now", href: "/join#join-form" },
      image: `${photo}/school-main-gate.jpg`,
    },
    {
      category: "Your money, your business",
      title: "Open expenses so the whole batch knows what was bought and why",
      cta: { label: "Follow the money", href: "/expenses" },
      image: `${photo}/school-batch-gathering.jpg`,
    },
    {
      category: "Schedule",
      title: "23 December 2026: the full day plan is coming soon",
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

export type Person = {
  role: string;
  name: string;
  text?: string;
  /** Without a picture the card shows the first letter of the name. */
  image: string | null;
  alt: string;
};

export const spotlight = {
  title: "Meet the Crew",
  /** The line above each team member's name. */
  memberRole: "Rag Day 27 Team",
  /** Shown only while there are no team members to list. */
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
  text: "School days end, but this one stays with us. Register, bring your energy, and help SSC 27 write its best chapter yet on 23 December 2026.",
  button: { label: "Register now", href: "/join#join-form" },
  image: `${photo}/school-gate-evening.jpg`,
  alt: "School entrance gate under an evening sky",
};

export const footer = {
  internal: [
    { label: "Team sign in", href: "/auth/login" },
  ],
  external: [] as { label: string; href: string }[],
  languageLabel: "Language",
  languages: [["en", "English"]],
  legal: "Rag Day 27 is brought to you by the SSC 27 batch of",
  parent: { label: "Bogura Cantonment Public School & College", href: "https://bcpsc.edu.bd/" },
  licenseLead: ". See you on",
  license: { label: "23 December 2026", href: "https://www.timeanddate.com/calendar/monthly.html?year=23&month=12" },
  social: [
    {
      label: "Facebook (Raiyan)",
      icon: "facebook",
      href: "https://www.facebook.com/raiyanbinrashidruhan/",
    },
    {
      label: "Facebook (Jotirmoy)",
      icon: "facebook",
      href: "https://www.facebook.com/jotirmoy.bhowmik.2024",
    },
    {
      label: "Instagram (Raiyan)",
      icon: "instagram",
      href: "https://instagram.com/raiyanruhan",
    },
    {
      label: "Instagram (Jotirmoy)",
      icon: "instagram",
      href: "https://instagram.com/wizard.spell_",
    },
    { label: "Portfolio (Raiyan)", icon: "portfolio", href: "https://raiyan.is-a.dev/" },
    { label: "Portfolio (Jotirmoy)", icon: "portfolio", href: "https://jotirmoy.is-a.dev/" },
  ],
};
