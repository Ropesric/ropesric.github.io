import type { BaseScene } from "../scenes/BaseScene";

export class SceneManager {
  private readonly scenes = new Map<string, BaseScene>();
  private readonly loaded = new Set<string>();
  private currentName: string | undefined;
  private currentScene: BaseScene | undefined;
  private overlay: HTMLDivElement | undefined;

  constructor(private readonly reducedMotion = false) {}

  register(scene: BaseScene): void {
    this.scenes.set(scene.name, scene);
  }

  async switchTo(name: string): Promise<void> {
    if (this.currentName === name) return;

    const next = this.scenes.get(name);
    if (!next) throw new Error(`Unknown scene: ${name}`);

    await this.fade(true);

    if (!this.loaded.has(name)) {
      await next.load();
      this.loaded.add(name);
    }

    if (this.currentScene) {
      await this.currentScene.exit();
      this.currentScene.dispose();
      if (this.currentName) this.loaded.delete(this.currentName);
    }

    this.currentName = name;
    this.currentScene = next;
    await next.enter();
    await this.fade(false);
  }

  update(delta: number, elapsed: number, now: number): void {
    this.currentScene?.update(delta, elapsed, now);
  }

  async dispose(): Promise<void> {
    if (this.currentScene) {
      await this.currentScene.exit();
      this.currentScene.dispose();
    }
    this.currentScene = undefined;
    this.currentName = undefined;
    this.loaded.clear();
    this.overlay?.remove();
    this.overlay = undefined;
  }

  private getOverlay(): HTMLDivElement {
    if (this.overlay) return this.overlay;

    const overlay = document.createElement("div");
    overlay.setAttribute("aria-hidden", "true");
    overlay.style.position = "fixed";
    overlay.style.inset = "0";
    overlay.style.zIndex = "10000";
    overlay.style.pointerEvents = "none";
    overlay.style.background = "#08151a";
    overlay.style.opacity = "0";
    overlay.style.transition = this.reducedMotion ? "none" : "opacity 220ms ease";
    document.body.appendChild(overlay);
    this.overlay = overlay;
    return overlay;
  }

  private async fade(toVisible: boolean): Promise<void> {
    if (this.reducedMotion) {
      this.getOverlay().style.opacity = toVisible ? "1" : "0";
      return;
    }

    this.getOverlay().style.opacity = toVisible ? "1" : "0";
    await new Promise<void>((resolve) => window.setTimeout(resolve, 220));
  }
}
