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
  city: { title: "City | Ropesric", heading: "Ropesric City" },
} satisfies Record<string, PageCopy>;

export const themeToggle = {
  toNight: "Switch to night theme",
  toDay: "Switch to day theme",
};
