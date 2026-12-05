export type Guide = {
  id: string;
  title: string;
  topic: "Prep & fit" | "Application" | "Aftercare";
  intro: string;
  steps: { title: string; copy: string }[];
};
export const guides: Guide[] = [
  {
    id: "prep",
    title: "The perfect prep",
    topic: "Prep & fit",
    intro: "A considered beginning makes all the difference.",
    steps: [
      {
        title: "Start clean",
        copy: "Wash your hands and dry them thoroughly. Remove any existing polish before you begin.",
      },
      {
        title: "Shape & tidy",
        copy: "Gently shape your natural nails and tidy the cuticle area with the tools supplied in your kit. Keep the nail surface free of oil.",
      },
      {
        title: "Your final check",
        copy: "If your kit includes a prep wipe, use it as directed and let your nails dry. Lay out your chosen tips before opening your adhesive.",
      },
    ],
  },
  {
    id: "glue",
    title: "Apply with nail glue",
    topic: "Application",
    intro: "A little preparation. A carefully placed press.",
    steps: [
      {
        title: "Fit before you glue",
        copy: "Prepare your nails and choose the right tip for each finger. Read the instructions supplied with your nail glue before opening it.",
      },
      {
        title: "Apply your adhesive",
        copy: "Use the amount and placement specified by your glue manufacturer. Keep adhesive away from skin and eyes; work on one nail at a time.",
      },
      {
        title: "Align & press",
        copy: "Align the tip with your natural nail, keeping it clear of the skin. Press firmly for the time specified by your adhesive instructions.",
      },
      {
        title: "Let your set settle",
        copy: "Follow the adhesive’s curing and aftercare instructions, including when you can expose your nails to water. Keep the instructions for removal.",
      },
    ],
  },
  {
    id: "tabs",
    title: "Apply with adhesive tabs",
    topic: "Application",
    intro: "Meet your easy outfit-change companion.",
    steps: [
      {
        title: "Choose your match",
        copy: "Prepare your natural nails, then choose a tip and an adhesive tab that fit each nail without overlapping the skin.",
      },
      {
        title: "Place & smooth",
        copy: "Apply the tab as directed on its packaging. Smooth it evenly over the nail, then remove the protective film.",
      },
      {
        title: "Press into place",
        copy: "Align the press-on and press firmly for the time specified by your tab manufacturer. Follow its settling and water-exposure guidance.",
      },
    ],
  },
  {
    id: "removal",
    title: "The gentle goodbye",
    topic: "Aftercare",
    intro: "Take your time. Keep the lovely details.",
    steps: [
      {
        title: "Know your adhesive",
        copy: "Check whether you used tabs or glue, and follow that product’s removal instructions. Different adhesives can require different removal methods.",
      },
      {
        title: "Soften, don’t force",
        copy: "Use the recommended soak or remover for your adhesive and press-ons. Never pull, pry or force a nail off. If it resists, give the recommended method more time.",
      },
      {
        title: "Clean & put away",
        copy: "Once removed, clean the press-ons according to the kit instructions. Dry them thoroughly and return them to their tray. Finish caring for your natural nails.",
      },
    ],
  },
  {
    id: "sizing",
    title: "Find your perfect fit",
    topic: "Prep & fit",
    intro: "A small fit check. A much better finish.",
    steps: [
      {
        title: "Try each tip dry",
        copy: "Before applying adhesive, lay a tip over your natural nail. Check each finger individually; your two hands may need different sizes.",
      },
      {
        title: "Check the edges",
        copy: "The tip should fit sidewall to sidewall, without overlapping your skin. If you are between sizes, choose a larger tip and gently file it only if your kit allows.",
      },
      {
        title: "Keep your fit notes",
        copy: "Arrange your selected tips in finger order. Keep a note of the sizes for that set, or book a complimentary fitting if you would like help.",
      },
    ],
  },
  {
    id: "care",
    title: "Keep your set lovely",
    topic: "Aftercare",
    intro: "Little habits for your favourite little details.",
    steps: [
      {
        title: "Follow the settling time",
        copy: "Follow your adhesive’s guidance for water exposure and aftercare. Keep the product instructions with your kit.",
      },
      {
        title: "Treat them thoughtfully",
        copy: "Use the right tools for opening packaging and other jobs instead of using your nail tips. Check your set regularly and follow the adhesive instructions if a tip lifts.",
      },
      {
        title: "Store for next time",
        copy: "After suitable removal, keep clean, dry press-ons in their tray. Whether a set can be reworn depends on the tips, adhesive and removal method used.",
      },
    ],
  },
];
