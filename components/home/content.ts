// All homepage text, links and image paths live here.
// Links set to "#" have no page behind them yet.

const img = "/rd/img";
const photo = `${img}/photos`;

export const brand = {
  name: "Mozilla Foundation",
  logo: `${img}/logo.svg`,
  symbol: `${img}/symbol.svg`,
  footerLogo: `${img}/logo-footer.svg`,
};

export const nav = [
  { label: "Meet Mozilla", href: "#" },
  {
    label: "What We Do",
    href: "#",
    children: [
      { label: "Imagine", href: "#" },
      { label: "Co-create", href: "#" },
      { label: "Mobilize", href: "#" },
    ],
  },
  { label: "Join Us", href: "/auth/sign-up" },
  { label: "Nothing Personal", href: "#" },
];

export const donate = { label: "Donate", href: "#donate" };

export const headline = {
  lead: "Make good",
  phrases: ["tech the norm", "things together", "ideas matter"],
  screenReader:
    "Make good tech the norm. Make good things together. Make good ideas matter",
};

export const heroVideo = {
  label: "Stand up for a better internet",
  text: "Hear from Mozilla Foundation’s Executive Director Nabiha Syed on why she is defiantly optimistic that the future of technology can be good, and we all need to roll up our sleeves to make it happen together.",
  image: `${photo}/hero-video.jpg`,
  alt: "Group of people looking at each other and smiling in conversation",
  videoUrl: "https://vimeo.com/1106211522",
};

export const heroPanels = [
  {
    label: "Get your idea funded",
    heading: "Building a better tech future? We'll fund you",
    description:
      "Our grantmaking supports changemakers building better. We're looking for who innovators are building the alternatives a better future demands. We support great work to scale without compromise.",
    cta: { label: "Get Funded", href: "#" },
    image: `${photo}/hero-funded.jpg`,
  },
  {
    label: "Be part of our community",
    heading: "Let’s roll up our sleeves",
    description:
      "Our tech future is not inevitable,it’s a design choice. And we can choose differently together. Join us to build a tech future: Powered by people. Open by design.",
    cta: { label: "Take Action", href: "/auth/sign-up" },
    image: `${photo}/hero-community.jpg`,
  },
];

export const signup = {
  heroTitle:
    "The Internet we deserve starts with you. Sign up for our newsletter.",
  footerTitle: "Stay updated with our newsletter",
  consent: "I'm okay with Mozilla handling my info as explained in this",
  privacy: { label: "Privacy Notice", href: "#" },
  emailError: "Please enter a valid email address.",
  consentError: "Please check this box if you want to proceed.",
  // Nothing collects signups yet, so submitting shows the failure message.
  failed:
    "Something went wrong and your signup wasn't completed. Please try again later.",
  button: "Sign Up",
};

export const pillars = [
  {
    headline: "We're building alternative digital futures",
    link: { label: "Calling all builders", href: "#" },
  },
  {
    headline: "Tech education that empowers, for everyone",
    link: { label: "Learn with us", href: "#" },
  },
  {
    headline: "Powered by our people and purpose",
    link: { label: "Let's mobilize", href: "#" },
  },
];

export const impact = {
  title: "Impact",
  stats: [
    { value: "6m+", label: "People in our global movement" },
    { value: "1m+", label: "Global voices donated for a more diverse internet" },
    { value: "$35m", label: "Grants awarded for a good technology future" },
  ],
};

export const force = { title: "Be a force for good technology." };

export const activationGroups = [
  [
    {
      category: "Incubator",
      title: "Democracy x AI Cohort - Call for proposals is now open",
      cta: { label: "Apply now", href: "#" },
      image: `${photo}/card-incubator.jpg`,
    },
    {
      category: "Your dataset, your power",
      title: "Mozilla Data Collective is rebuilding the AI data ecosystem with communities at the centre",
      cta: { label: "Join MDC:Create, Curate, Control", href: "#" },
      image: `${photo}/card-data.png`,
    },
    {
      category: "Be inspired",
      title:
        "Nothing Personal: A counterculture magazine for independent thinkers",
      cta: { label: "Read from the front lines of digital culture", href: "#" },
      image: `${photo}/card-magazine.jpg`,
    },
  ],
  [
    {
      category: "Creative Futures",
      title:
        "Imagine Intel zine examines how artists and creative workers are approaching creative purpose at the Dawn of AI",
      cta: { label: "Check out the digital zine", href: "#" },
      image: `${photo}/card-zine.png`,
    },
  ],
];

export const spotlight = {
  title: "Community Spotlight",
  people: [
    {
      role: "Festival Wrangler",
      name: "Surabhi Srivastava",
      text: "Surabhi explores how media can be a lever to drive social impact at RNW Media in the Netherlands. She is focused on the intersection of media and AI ethics. She wants real impact for her community, where \"diverse groups of people have a voice, and the decision-making power to co-design and co-create tech that serves public interest.\"",
      image: `${photo}/spotlight-1.jpg`,
      alt: "A person standing outside in front of a body of water",
    },
    {
      role: "Faculty",
      name: "Dr. Mary Mwadulo",
      text: "Dr. Mary is reimagining tech education in Kenya. As the Dean of Computing and Informatics at Meru University, she's bridging the gap between what her students are learning and the real challenges in their communities. For her, building better technology starts with listening, \"it's not just about coding, it's about understanding people's needs.\"",
      image: `${photo}/spotlight-2.jpg`,
      alt: "A person standing in front of a white wall with hands clasped",
    },
    {
      role: "Common Voice",
      name: "Irvin Chen",
      text: "Irvin is inspiring more people to build a better digital future. As a longtime contributor and volunteer community lead for the Mozilla Taiwan Community, Irvin is passionate about turning open-source technology into local impact. He has dedicated years to projects like Firefox, Support Mozilla (SUMO), MDN, and Common Voice.",
      image: `${photo}/spotlight-3.jpg`,
      alt: "A person standing in front of a black backdrop",
    },
  ],
};

export const featured = {
  title: "Donate to Mozilla Foundation",
  text: "Together we have the power to make good on the promise of the Internet. Join our global movement and make a contribution today to shape the future of technology.",
  button: { label: "Donate now", href: "#" },
  image: `${photo}/donate.jpg`,
  alt: "A woman looks into a crowd",
};

export const footer = {
  internal: [
    { label: "Licensing", href: "#" },
    { label: "Annual Reports & Financials", href: "#" },
    { label: "Press Center", href: "#" },
    { label: "Grantmaking", href: "#" },
  ],
  external: [
    { label: "Careers", href: "#" },
    { label: "Privacy", href: "#" },
    { label: "Cookies", href: "#" },
    { label: "Legal", href: "#" },
    { label: "Participation guidelines", href: "#" },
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
  legal: "Mozilla Foundation is a global non-profit and parent of the",
  parent: { label: "Mozilla Corporation", href: "#" },
  licenseLead: ". Most content available under a",
  license: { label: "Creative Commons license", href: "#" },
  social: [
    { label: "Bluesky", icon: "bluesky", href: "#" },
    { label: "Instagram", icon: "instagram", href: "#" },
    { label: "LinkedIn", icon: "linkedin", href: "#" },
    { label: "Spotify", icon: "spotify", href: "#" },
    { label: "TikTok", icon: "tiktok", href: "#" },
  ],
};
