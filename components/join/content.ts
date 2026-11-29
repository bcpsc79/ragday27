// All Join In page text and image paths live here.

const photo = "/rd/img/photos";

export const hero = {
  title: "Include me",
  text: "Rag Day 27 is only for SSC 27 of BCPSC. Put your name down and show up on 15 December 2026.",
  button: "Fill in the form",
  day: "15",
  month: "December 2026",
  photos: [
    {
      src: `${photo}/school-march-past.jpg`,
      alt: "Students marching past on the school field",
    },
    {
      src: `${photo}/school-group-display.jpg`,
      alt: "Students performing a group display at the school sports day",
    },
    {
      src: `${photo}/school-batch-gathering.jpg`,
      alt: "A batch gathered for a programme at the school",
    },
  ],
};

export const form = {
  title: "Add your name",
  note: "",
  who: {
    title: "Who’s coming?",
    name: { label: "Full name", error: "Tell us your name." },
    nickname: {
      label: "Name on your shirt",
      description: "Optional. Nickname, legend name, you choose.",
    },
    section: { label: "Section", error: "Add your section." },
    roll: { label: "Class roll", error: "Use numbers only for your roll." },
  },
  contact: {
    title: "How do we reach you?",
    phone: {
      label: "Mobile number",
      description: "",
      error: "That mobile number doesn’t look right.",
    },
    email: {
      label: "Email",
      description: "",
      error: "Oops, that email doesn’t look right.",
    },
  },
  shirt: {
    title: "Pick your shirt size",
    sizes: ["S", "M", "L", "XL", "XXL"],
    error: "Pick a size.",
  },
  consent: {
    text: "I'm okay with the Rag Day 27 team handling my info.",
    link: { label: "", href: "#" },
    error: "Tick this box first, then we’re good to go.",
  },
  button: "Include me",
  // Nothing collects registrations yet, so the page says so after submitting.
  failed: {
    heading: "Not sent yet.",
    text: "Registration isn’t switched on, so nothing was saved. Please check back soon.",
  },
};

export const next = {
  title: "While you’re here",
  cards: [
    {
      headline: "One batch, one unforgettable day",
      link: { label: "See what’s on", href: "/" },
    },
    {
      headline: "Money you can track, down to the last taka",
      link: { label: "Check the expenses", href: "#" },
    },
    {
      headline: "Made by SSC 27, for SSC 27",
      link: { label: "Meet the team", href: "/" },
    },
  ],
};
