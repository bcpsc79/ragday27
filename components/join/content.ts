// All Join In page text and image paths live here.

const photo = "/rd/img/photos";

// Demo picture, used for every product until the real designs arrive.
const demoDesign =
  "https://res.cloudinary.com/dzjrhl1vi/image/upload/v1796473682/uploads/1796473677680-WhatsApp%20Image%202026-12-02%20at%203.45.27%20PM.jpeg.jpg";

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
    id: {
      label: "ID number",
      description: "6 digits, like 001541.",
      error: "Enter your 6 digit ID, like 001541.",
    },
    section: { label: "From", error: "Add your section." },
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
    compulsory: {
      title: "What your fee pays for",
      intro: "Everyone pays the same share of these costs. Food and drinks are included for everyone.",
      columns: ["Item", "Batch cost", "Your share"],
      total: "Total",
      rounding: "Fee, rounded up",
      shirt: {
        name: "White shirt",
        note: "Girls wear this on the day. Pick your size.",
      },
    },
    sizeLabel: "Size",
    pieces: (n: number) => (n === 1 ? "piece" : "pieces"),
    extras: {
      title: "Extras",
      intro: "",
      viewDesign: "View design",
      add: "Add",
      addSize: "Add another size",
      remove: "Remove",
      sizeChart: "Size chart",
      sizeError: "Pick a size for every piece.",
    },
    // Name and picture for each product id. Price, sizes, styles and who it is
    // for come from the products table. Products that share a group id are
    // shown as one row with a style dropdown on the join form.
    products: [
      { id: "tshirt-drop", name: "Drop Shoulder T-shirt", design: demoDesign, group: "tshirt" },
      { id: "tshirt-polo", name: "Polo T-shirt", design: demoDesign, group: "tshirt", groupDefault: true },
      { id: "bag", name: "Bag", design: demoDesign },
      { id: "keyring", name: "Key ring", design: demoDesign },
      { id: "cap", name: "Cap", design: demoDesign },
      { id: "plain", name: "Plain T-shirt", design: demoDesign },
    ] as { id: string; name: string; design: string; group?: string; groupDefault?: boolean }[],
    // Display label for each product group id.
    productGroupLabels: { tshirt: "T-shirt" } as Record<string, string>,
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
    steps: (bkashTotal: string, method: string, number: string) =>
      `Use bKash “${method}” to send ${bkashTotal} to ${number} (includes 1.85% cashout charge). Then fill in the number you paid from.`,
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
    idNumber:
      "This ID number is already registered. Talk to the team if that wasn’t you.",
    closed: "Registration isn’t open right now. Check back soon.",
    changed: (total: string) =>
      `Prices changed while you were on this page. Your total is now ${total}. Nothing was sent. Check it, then send again.`,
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
