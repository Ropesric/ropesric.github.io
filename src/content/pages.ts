export interface PageCopy {
  title: string;
  heading: string;
  backLink?: string;
  labels?: Record<string, string>;
}

export const pages = {
  home: { title: "Ropesric", heading: "Ropesric" },
  services: { title: "Services | Ropesric", heading: "Services" },
  howWeWork: { title: "How we work | Ropesric", heading: "How we work" },
  why: { title: "Why Ropesric | Ropesric", heading: "Why Ropesric" },
  notFound: {
    title: "Page not found | Ropesric",
    heading: "Page not found",
    backLink: "Back to the home page",
  },
  devTokens: {
    title: "Design tokens | Ropesric",
    heading: "Design tokens",
    labels: {
      colours: "Colours",
      type: "Type scale",
      radius: "Radius",
      shadow: "Shadow",
      spacing: "Spacing",
      glass: "Glass",
      sample: "Sample text",
      button: "Sample button",
      glassNote: "Glass card over a sky gradient",
    },
  },
  devComponents: {
    title: "Base components | Ropesric",
    heading: "Base components",
    labels: {
      sampleNote: "Sample copy for the dev gallery, not site content",
      card: "GlassCard",
      cardShort: "Sample card with a short line",
      cardLong:
        "Sample card with a longer line of text to show how the content wraps inside the card on narrow screens without overflowing.",
      cardArticle: "Sample card rendered as an article element",
      button: "GlassButton",
      primary: "Sample primary",
      secondary: "Sample secondary",
      primaryLink: "Sample email link",
      primaryDisabled: "Sample primary disabled",
      secondaryDisabled: "Sample secondary disabled",
      longButton: "Sample button with a much longer label that has to wrap on a phone",
      pill: "Pill",
      pillInk: "Sample ink pill",
      pillGlass: "Sample glass pill",
      pillLong: "Sample pill with a long label that wraps",
      note: "HandNote",
      noteShort: "Sample handwritten note",
      noteLong: "Sample handwritten note with more words so it has to wrap on a narrow screen",
    },
  },
  city: { title: "City | Ropesric", heading: "Ropesric City" },
} satisfies Record<string, PageCopy>;

export const themeToggle = {
  toNight: "Switch to night theme",
  toDay: "Switch to day theme",
};
