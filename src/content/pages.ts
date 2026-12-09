export interface PageCopy {
  title: string;
  heading: string;
}

export const pages = {
  home: { title: "Ropesric", heading: "Ropesric" },
  services: { title: "Services | Ropesric", heading: "Services" },
  howWeWork: { title: "How we work | Ropesric", heading: "How we work" },
  why: { title: "Why Ropesric | Ropesric", heading: "Why Ropesric" },
  notFound: { title: "Page not found | Ropesric", heading: "Page not found" },
  city: { title: "City | Ropesric", heading: "Ropesric City" },
} satisfies Record<string, PageCopy>;
