// <action-card>: runs the CSS loop only while the card is on screen. No inline script.
// Until observed the card stays paused (data-playing absent), so the resting frame shows.
export class ActionCard extends HTMLElement {
  private observer: IntersectionObserver | null = null;

  connectedCallback(): void {
    if (typeof IntersectionObserver === "undefined") return; // no observer: stay paused on the final state
    const target = this.firstElementChild ?? this;
    this.observer = new IntersectionObserver((entries) => {
      for (const e of entries) this.toggleAttribute("data-playing", e.isIntersecting);
    });
    this.observer.observe(target);
  }

  disconnectedCallback(): void {
    this.observer?.disconnect();
    this.observer = null;
  }
}

if (!customElements.get("action-card")) customElements.define("action-card", ActionCard);
