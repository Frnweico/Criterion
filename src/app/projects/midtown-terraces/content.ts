/**
 * The Midtown Terraces: page content.
 * All copy lives here so Codex (or the CMS later) can update figures in one place.
 * Prices follow the product paper (semi-finished ₦300m). Spelling: Gwarinpa.
 */

export type PhaseStatus = "Complete" | "Ongoing" | "Next";

export const PROPERTY = {
  name: "The Midtown Terraces",
  area: "Gwarinpa, Abuja",
  eyebrow: "The Midtown Terraces · Gwarinpa, Abuja",
  address: "Plot 237, along 69 21A road Gwarinpa II Estate, Abuja",
  coordinates: { lat: 9.1191331, lng: 7.3799771 },
  prices: {
    finishedLong: "NGN 350,000,000",
    semiLong: "NGN 300,000,000",
    finishedShort: "₦350 million",
    semiShort: "₦300 million",
  },
  availability: "2 of 4 homes available",
  projectedCompletion: "Q4 2026",
  handover: "After Q4 2026",
};

export const HERO = {
  title: "A Home You Can See Taking Shape",
  image: "/images/midtown-main.jpg",
  imageAlt: "The Midtown Terraces in Gwarinpa, Abuja",
  cta: "Request a Private Viewing",
  remainHighlight: "Two homes",
  remainRest: " remain in Gwarinpa.",
  progressLine: "Three of five construction milestones are complete. Roofing and plastering are ongoing.",
};

export type Phase = {
  id: string;
  number: number;
  title: string;
  status: PhaseStatus;
  /** Shown when the phase is expanded. Omit to make the row non-expandable. */
  description?: string;
  image?: string;
  imageAlt?: string;
  photoCaption?: string;
};

export const PROGRESS = {
  eyebrow: "Construction progress",
  title: "See Where Your Home Stands Today",
  intro: "Foundation and both floor slabs are complete. Roofing and plastering are ongoing.",
  phases: [
    {
      id: "foundation",
      number: 1,
      title: "Foundation",
      status: "Complete",
      description:
        "Foundation works, substructure blockwork, and reinforced ground-floor columns with starter bars are cast and complete.",
      image: "/images/midtown-milestone-1-foundation.webp",
      imageAlt: "Completed foundation with reinforced ground-floor columns at The Midtown Terraces",
      photoCaption: "Foundation milestone · Completed",
    },
    {
      id: "first-floor-slab",
      number: 2,
      title: "First-floor slab",
      status: "Complete",
      description:
        "Structural columns, timber formwork, and shoring erected in preparation for casting the first-floor slab.",
      image: "/images/midtown-milestone-2-first-floor-slab.webp",
      imageAlt: "Timber formwork and shoring for the first-floor slab",
      photoCaption: "First-floor slab milestone · Completed",
    },
    {
      id: "second-floor-slab",
      number: 3,
      title: "Second-floor slab",
      status: "Complete",
      description:
        "Lower-level blockwork raised and the second-floor slab deck installed across the terrace structure, with balcony shoring in place.",
      image: "/images/midtown-milestone-3-second-floor-slab.webp",
      imageAlt: "Second-floor slab deck installed across the terrace",
      photoCaption: "Second-floor slab milestone · Completed",
    },
    {
      id: "roofing-plastering",
      number: 4,
      title: "Roofing and plastering",
      status: "Ongoing",
      description:
        "Roof-level steel reinforcement cages and initial timber truss framing are in place above the top slab as roofing works progress.",
      image: "/images/midtown-milestone-4-blockwork.webp",
      imageAlt: "Roof-level reinforcement and timber truss framing above the top slab",
      photoCaption: "Roofing and plastering milestone · Ongoing",
    },
    { id: "final-works", number: 5, title: "Final works", status: "Next" },
  ] satisfies Phase[],
};

export const HOME = {
  eyebrow: "The Home",
  title: "A Home Built Around Daily Living",
  intro: "A four-bedroom terrace with BQ, across three floors. Just four homes in the development.",
  specHeader: ["Specification", "Details"] as const,
  specs: [
    ["Property type", "Terrace home"],
    ["Bedrooms", "4"],
    ["Floors", "3"],
    ["BQ", "Included"],
    ["Availability", "2 of 4 homes available"],
    ["Finished price", "₦350 million"],
    ["Semi-finished price", "₦300 million"],
  ] as const,
};

export const FLOORS = {
  title: "Explore the Floor Plans",
  label: "Floor",
  floors: [
    {
      id: "ground",
      name: "Ground Floor",
      image: "/images/midtown-floor-ground.webp",
      imageAlt: "Ground-floor plan for the four Midtown Terraces homes",
    },
    {
      id: "first",
      name: "First Floor",
      image: "/images/midtown-floor-first.webp",
      imageAlt: "First-floor plan for the four Midtown Terraces homes",
    },
    {
      id: "second",
      name: "Second Floor",
      image: "/images/midtown-floor-second.webp",
      imageAlt: "Second-floor plan for the four Midtown Terraces homes",
    },
  ],
  defaultFloor: "first",
};

export const GALLERY = {
  title: "Gallery",
  disclaimer: "Interior visualizations are illustrative only and not representations of the final delivered design.",
};

export const LOCATION = {
  eyebrow: "Location",
  title: "An Abuja Address That Works Beyond Today",
  intro: "An established Abuja neighbourhood, with everyday essentials and key city destinations within reach.",
  addressLabel: "Property address",
  nearbyLabel: "Nearby destinations",
  nearby: ["Jabi", "Life Camp", "City centre"],
};

export const PAYMENT = {
  eyebrow: "Build As You Pay",
  title: "Your Payment Should Have Something to Show for It",
  intro: "Five payments of ₦70 million, tied to completed construction milestones.",
  priceLabel: "Price",
  priceValue: "₦350 million, finished",
  tableHeader: ["Construction milestone", "Payment", "Status"] as const,
  rows: [
    { milestone: "Foundation", payment: "₦70 million", status: "Complete" },
    { milestone: "First-floor slab", payment: "₦70 million", status: "Complete" },
    { milestone: "Second-floor slab", payment: "₦70 million", status: "Complete" },
    { milestone: "Roofing and plastering", payment: "₦70 million", status: "Ongoing" },
    { milestone: "Final works", payment: "₦70 million", status: "Next" },
  ] as { milestone: string; payment: string; status: PhaseStatus }[],
  joiningLead: "Joining now?",
  joiningRest: " Your first payment covers all completed stages. The remaining payments follow completed milestones.",
  separateLabel: "Separate price option",
  separateValue: "₦300 million, semi-finished",
};

export const VIEWING = {
  title: "See The Midtown Terraces for Yourself",
  intro: "See the progress, explore the home and discuss your next step.",
  formTitle: "Request a Private Viewing",
  productPaperHref: "/midtown-terraces-product-paper.pdf",
  productPaperButton: "Download Product Paper",
  timingNote: "Your preferred time is subject to confirmation.",
  timelineOptions: ["Ready now", "Within 3 months", "Within 6 months", "Still exploring"],
  submit: "Request a Private Viewing",
};

export const CHECKLIST = {
  eyebrow: "Buyer checklist",
  title: "A practical guide for serious homebuyers.",
  intro: "Get a short checklist to help you approach any property decision with more clarity, better questions, and fewer assumptions.",
  button: "Send me the checklist",
  note: "We’ll send the checklist and relevant real estate insights. No spam.",
};
