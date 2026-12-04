import { ASSET_PROGRESS_EVENT, type AssetProgressDetail } from "../core/Assets";

export class LoadingScreen {
  readonly element: HTMLElement;
  private readonly label: HTMLElement;
  private readonly bar: HTMLElement;
  private readonly progressHandler = (event: Event): void => {
    const detail = (event as CustomEvent<AssetProgressDetail>).detail;
    this.update(detail.progress, `Loading ${detail.url.split("/").pop() ?? "asset"}...`);
  };

  constructor() {
    const element = document.createElement("section");
    element.setAttribute("role", "status");
    element.setAttribute("aria-live", "polite");
    element.hidden = true;
    element.style.position = "fixed";
    element.style.inset = "0";
    element.style.zIndex = "9000";
    element.style.display = "grid";
    element.style.placeItems = "center";
    element.style.background = "#08151a";
    element.style.color = "#eef3f0";
    element.style.fontFamily = "system-ui, sans-serif";
    element.innerHTML = `
      <div style="width:min(320px,70vw);text-align:center">
        <p data-loading-label style="margin:0 0 12px;font-size:13px;letter-spacing:.08em;text-transform:uppercase">Loading assets...</p>
        <div style="height:3px;background:rgba(255,255,255,.16);overflow:hidden">
          <span data-loading-bar style="display:block;width:0;height:100%;background:#9ed4c5;transition:width 120ms linear"></span>
        </div>
      </div>
    `;
    document.body.appendChild(element);
    this.element = element;
    this.label = element.querySelector<HTMLElement>("[data-loading-label]")!;
    this.bar = element.querySelector<HTMLElement>("[data-loading-bar]")!;
    window.addEventListener(ASSET_PROGRESS_EVENT, this.progressHandler);
  }

  show(message = "Loading assets..."): void {
    this.update(0, message);
    this.element.hidden = false;
  }

  update(progress: number, message?: string): void {
    const clamped = Math.max(0, Math.min(1, progress));
    this.bar.style.width = `${clamped * 100}%`;
    if (message) this.label.textContent = message;
  }

  hide(): void {
    this.update(1);
    this.element.hidden = true;
  }

  dispose(): void {
    window.removeEventListener(ASSET_PROGRESS_EVENT, this.progressHandler);
    this.element.remove();
  }
}
