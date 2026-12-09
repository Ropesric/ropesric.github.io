const STORAGE_KEY = "theme";
type Theme = "day" | "night";

function readChoice(): Theme | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === "day" || v === "night" ? v : null;
  } catch {
    return null;
  }
}

function saveChoice(theme: Theme): void {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // storage blocked (private mode): the choice lasts for this page only
  }
}

export class ThemeToggle extends HTMLElement {
  private button: HTMLButtonElement | null = null;
  private media = window.matchMedia("(prefers-color-scheme: dark)");

  private readonly onOsChange = (e: MediaQueryListEvent): void => {
    if (readChoice() !== null) return;
    document.documentElement.dataset.theme = e.matches ? "night" : "day";
    this.sync();
  };

  private readonly onClick = (): void => {
    const next: Theme = this.current() === "night" ? "day" : "night";
    document.documentElement.dataset.theme = next;
    saveChoice(next);
    this.sync();
  };

  connectedCallback(): void {
    this.button = this.querySelector("button");
    this.button?.addEventListener("click", this.onClick);
    this.media.addEventListener("change", this.onOsChange);
    this.sync();
  }

  disconnectedCallback(): void {
    this.button?.removeEventListener("click", this.onClick);
    this.media.removeEventListener("change", this.onOsChange);
  }

  private current(): Theme {
    return document.documentElement.dataset.theme === "night" ? "night" : "day";
  }

  private sync(): void {
    if (!this.button) return;
    const night = this.current() === "night";
    this.button.setAttribute("aria-pressed", String(night));
    const label = night ? this.dataset.labelToDay : this.dataset.labelToNight;
    if (label) this.button.setAttribute("aria-label", label);
  }
}

if (!customElements.get("theme-toggle")) customElements.define("theme-toggle", ThemeToggle);
