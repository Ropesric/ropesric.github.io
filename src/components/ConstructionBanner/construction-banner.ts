// <construction-banner>: the crane hook sways only while the banner is on screen. No inline script.
// Until observed (or without IntersectionObserver) the hook stays paused at rest.
export class ConstructionBannerElement extends HTMLElement {
  private observer: IntersectionObserver | null = null;

  connectedCallback(): void {
    if (typeof IntersectionObserver === "undefined") return;
    this.observer = new IntersectionObserver((entries) => {
      for (const e of entries) this.toggleAttribute("data-playing", e.isIntersecting);
    });
    this.observer.observe(this);
  }

  disconnectedCallback(): void {
    this.observer?.disconnect();
    this.observer = null;
  }
}

if (!customElements.get("construction-banner"))
  customElements.define("construction-banner", ConstructionBannerElement);
