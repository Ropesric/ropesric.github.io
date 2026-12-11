// Marks each .stop-scene with data-in-view while it is on screen, so its idle loop runs only then.
// Plain external module (no inline script, CSP). Without IntersectionObserver the loops stay paused.
export function initStopInView(root: ParentNode = document): IntersectionObserver | null {
  if (typeof IntersectionObserver === "undefined") return null;
  const observer = new IntersectionObserver((entries) => {
    for (const e of entries) e.target.toggleAttribute("data-in-view", e.isIntersecting);
  });
  root.querySelectorAll(".stop-scene").forEach((el) => observer.observe(el));
  return observer;
}

if (typeof document !== "undefined") initStopInView();
