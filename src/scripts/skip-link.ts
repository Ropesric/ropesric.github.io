// Skip link: give the target a temporary tabindex so it can take focus, then drop it on blur.
// <main> carries no tabindex in the markup; without JS the link still jumps to #main.
document.querySelector<HTMLAnchorElement>("a.skip-link")?.addEventListener("click", (event) => {
  const href = (event.currentTarget as HTMLAnchorElement).getAttribute("href") ?? "";
  if (!href.startsWith("#") || href.length < 2) return;
  const target = document.getElementById(decodeURIComponent(href.slice(1)));
  if (!target) return;
  target.setAttribute("tabindex", "-1");
  target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
  target.focus();
});
