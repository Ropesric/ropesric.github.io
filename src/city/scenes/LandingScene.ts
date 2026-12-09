import type { Assets } from "../core/Assets";
import type { BaseScene } from "./BaseScene";

export interface LandingSceneElements {
  startScreen: HTMLElement;
  startButton: HTMLButtonElement;
  startTitle: HTMLElement;
  startKicker: HTMLElement;
  startState: HTMLElement;
  onProgress: (message: string, amount: number) => void;
}

export class LandingScene implements BaseScene {
  readonly name = "landing";
  private loaded = false;
  private started = false;
  private audioContext: AudioContext | undefined;
  private readonly clickHandler = (): void => {
    void this.start();
  };

  constructor(
    private readonly elements: LandingSceneElements,
    private readonly assets: Assets,
    private readonly onStart: () => void,
  ) {}

  async load(): Promise<void> {
    if (this.loaded) return;
    this.elements.onProgress("Preparing the hero aircraft", 0.82);
    await this.assets.loadGLTF("models/covered_car/covered_car_1k.glb");
    this.elements.onProgress("Hero scene ready", 1);
    this.loaded = true;
  }

  enter(): void {
    this.elements.startScreen.classList.remove("is-hidden");
    this.elements.startScreen.classList.add("is-ready");
    this.elements.startButton.disabled = false;
    this.elements.startButton.removeAttribute("aria-disabled");
    this.elements.startTitle.textContent = "Ready for takeoff.";
    this.elements.startKicker.textContent = "ROPESRIC CITY / ARRIVAL LOADED";
    this.elements.startState.textContent = "Press START to begin the cinematic";
    this.elements.startButton.addEventListener("click", this.clickHandler);
  }

  update(_delta: number, _elapsed: number, _now: number): void {}

  exit(): void {
    this.elements.startButton.removeEventListener("click", this.clickHandler);
    this.elements.startScreen.classList.add("is-hidden");
    window.setTimeout(() => this.elements.startScreen.remove(), 1200);
  }

  dispose(): void {
    this.exit();
    void this.audioContext?.close();
    this.audioContext = undefined;
  }

  private async start(): Promise<void> {
    if (this.started) return;
    this.started = true;
    this.elements.startButton.disabled = true;
    await this.unlockAudio();
    this.onStart();
  }

  private async unlockAudio(): Promise<void> {
    if (!this.audioContext) {
      this.audioContext = new AudioContext();
    }
    if (this.audioContext.state === "suspended") {
      await this.audioContext.resume();
    }
  }
}
