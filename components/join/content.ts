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
      description: "We email you when your registration is approved or rejected.",
      error: "Oops, that email doesn’t look right.",
    },
  },
  gender: {
    label: "Boy or girl",
    options: [
      { value: "boy", label: "Boy" },
      { value: "girl", label: "Girl" },
    ],
    error: "Pick one so we show the right items.",
  },
  order: {
    // Cost of each compulsory item for the whole batch, split over `students`.
    students: 350,
    fee: 390,
    compulsory: {
      title: "What your fee pays for",
      intro: "Everyone pays the same share of these costs.",
      studentsNote: (students: number) =>
        ``,
      items: [
        { name: "Teachers’ gifts and bouquets", cost: 6500 },
        { name: "Videographer", cost: 20000 },
        { name: "Cake, 22 kg", cost: 28600 },
        { name: "Food and drinks", cost: 70000 },
        {
          name: "Photo booth, banner, cards and decorations",
          cost: 10000,
        },
      ],
      columns: ["Item", "Batch cost", "Your share"],
      total: "Total",
      rounding: "Fee, rounded up",
      shirt: {
        name: "White shirt",
        note: "Girls wear this on the day. Pick your size.",
        price: 250,
      },
    },
    sizeLabel: "Size",
    pieces: (n: number) => (n === 1 ? "piece" : "pieces"),
    extras: {
      title: "Extras",
      intro: "",
      add: "Add",
      addSize: "Add another size",
      remove: "Remove",
      sizeChart: "Size chart",
      sizeError: "Pick a size for every piece.",
    },
    products: [
      {
        id: "tshirt",
        name: "T-shirt",
        price: 450,
        sizes: true,
        for: ["boy", "girl"],
      },
      {
        id: "bag",
        name: "Bag",
        price: 600,
        sizes: false,
        for: ["boy", "girl"],
      },
      {
        id: "keyring",
        name: "Key ring",
        price: 35,
        sizes: false,
        for: ["boy", "girl"],
      },
      {
        id: "cap",
        name: "Cap",
        price: 100,
        sizes: false,
        for: ["boy", "girl"],
      },
      {
        id: "plain",
        name: "Plain T-shirt",
        price: 100,
        sizes: true,
        for: ["boy"],
      },
    ],
    summary: {
      title: "Your total",
      empty: "Pick boy or girl to see your total.",
      fee: "Batch fee",
      total: "Total",
    },
  },
  sizeChart: {
    title: "Size chart",
    note: "Measured flat, in inches. Not sure? Go one size up.",
    // Placeholder numbers until the real chart is measured.
    columns: ["Size", "Chest", "Length"],
    rows: [
      ["S", "36", "26"],
      ["M", "38", "27"],
      ["L", "40", "28"],
      ["XL", "42", "29"],
      ["XXL", "44", "30"],
    ],
    close: "Close",
  },
  shirt: {
    title: "Pick your shirt size",
    sizes: ["S", "M", "L", "XL", "XXL"],
    error: "Pick a size.",
  },
  // Registration stays closed until an admin has set the fee and bKash number.
  payment: {
    title: "Pay your fee",
    cash: {
      choice: "Pay cash by hand instead.",
      to: {
        label: "Pay to",
        choose: "Choose a name",
        error: "Pick who you’ll pay.",
      },
      steps: (fee: string, name?: string) =>
        name
          ? `Send this form, then hand ${fee} in cash to ${name}.`
          : `Pick who you’ll pay, send this form, then hand them ${fee} in cash.`,
    },
    loading: "Loading payment details.",
    closed: "Registration isn’t open yet. Check back soon.",
    unavailable: "Payment details didn’t load. Reload the page.",
    steps: (fee: string, method: string, number: string) =>
      `Use bKash “${method}” to send ${fee} to ${number}. Then fill in the number you paid from.`,
    sender: {
      label: "Your bKash number",
      description: "The 11 digit number you sent the money from.",
      error: "Enter the 11 digit number you paid from.",
    },
    trx: {
      label: "Transaction ID",
      description: "Optional. It helps us find your payment faster.",
      error: "Check the transaction ID.",
    },
  },
  consent: {
    text: "I'm okay with the Rag Day 27 team handling my info.",
    link: { label: "", href: "#" },
    error: "Tick this box first, then we’re good to go.",
  },
  button: "Include me",
  sending: "Sending",
  sent: {
    heading: "Got it.",
    text: "An admin will check your payment, then email you.",
    cash: (fee: string, name: string) =>
      `Now hand ${fee} to ${name}. We email you once it’s received.`,
  },
  failed: {
    heading: "Not sent.",
    duplicate:
      "This section and roll is already registered. Talk to the team if that wasn’t you.",
    transaction: "That transaction ID has been used already.",
    other: "Something went wrong and nothing was saved. Please try again.",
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
      link: { label: "Check the expenses", href: "/expenses" },
    },
    {
      headline: "Made by SSC 27, for SSC 27",
      link: { label: "Meet the team", href: "/" },
    },
  ],
};
