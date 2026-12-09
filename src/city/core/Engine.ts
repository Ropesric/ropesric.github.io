import {
  Color,
  FogExp2,
  NoToneMapping,
  PCFSoftShadowMap,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from "three";
import type { EffectComposer } from "postprocessing";
import type { GUI } from "lil-gui";
import type Stats from "stats.js";

export type EngineUpdate = (delta: number, elapsed: number, now: number) => void;

export class Engine {
  readonly scene = new Scene();
  readonly camera: PerspectiveCamera;
  readonly renderer: WebGLRenderer;
  private composer: EffectComposer | undefined;
  private rafId = 0;
  private running = false;
  private update: EngineUpdate = () => {};
  private lastTime = 0;
  private elapsed = 0;
  private debugGui: GUI | undefined;
  private stats: Stats | undefined;
  private debugInfo:
    | {
        pixelRatio: number;
        drawCalls: number;
        triangles: number;
        geometries: number;
        textures: number;
      }
    | undefined;
  private readonly resizeHandler = (): void => this.resize();
  private readonly hashChangeHandler = (): void => this.syncDebugTools();

  constructor(canvas: HTMLCanvasElement, reducedMotion: boolean) {
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = NoToneMapping;
    this.renderer.shadowMap.enabled = !reducedMotion;
    this.renderer.shadowMap.type = PCFSoftShadowMap;
    this.renderer.toneMappingExposure = 1;

    this.camera = new PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 2400);
    this.scene.background = new Color("#be9d7a");
    this.scene.fog = new FogExp2("#be9d7a", 0.00072);
    window.addEventListener("resize", this.resizeHandler);
    window.addEventListener("hashchange", this.hashChangeHandler);
    this.syncDebugTools();
  }

  setComposer(composer: EffectComposer): void {
    this.composer = composer;
    this.resize();
  }

  start(update: EngineUpdate): void {
    if (this.running) {
      this.update = update;
      return;
    }
    this.update = update;
    this.running = true;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.animate);
  }

  stop(): void {
    if (!this.running) return;
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }

  resize(): void {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.composer?.setSize(width, height);
  }

  dispose(): void {
    this.stop();
    window.removeEventListener("resize", this.resizeHandler);
    window.removeEventListener("hashchange", this.hashChangeHandler);
    this.debugGui?.destroy();
    this.debugGui = undefined;
    this.stats?.dom.remove();
    this.stats = undefined;
    this.debugInfo = undefined;
    this.composer?.dispose();
    this.composer = undefined;
    this.renderer.dispose();
  }

  private readonly animate = (now: number): void => {
    if (!this.running) return;

    const rawDelta = (now - this.lastTime) / 1000;
    const delta = Math.min(Math.max(rawDelta, 0), 1 / 30);
    this.lastTime = now;
    this.elapsed += delta;

    this.stats?.begin();
    this.update(delta, this.elapsed, now);
    if (this.composer) {
      this.composer.render(delta);
    } else {
      this.renderer.render(this.scene, this.camera);
    }
    this.stats?.end();
    this.updateDebugInfo();
    this.rafId = requestAnimationFrame(this.animate);
  };

  private syncDebugTools(): void {
    if (window.location.hash === "#debug") {
      if (!this.debugGui) void this.initDebugTools();
    } else {
      this.debugGui?.destroy();
      this.debugGui = undefined;
      this.stats?.dom.remove();
      this.stats = undefined;
      this.debugInfo = undefined;
    }
  }

  private async initDebugTools(): Promise<void> {
    const [{ GUI }, statsModule] = await Promise.all([import("lil-gui"), import("stats.js")]);
    if (window.location.hash !== "#debug" || this.debugGui) return;

    const statsExports = statsModule as unknown as { default?: new () => Stats };
    const StatsConstructor = statsExports.default ?? (statsModule as unknown as new () => Stats);
    this.stats = new StatsConstructor();
    this.stats.showPanel(0);
    this.stats.dom.style.position = "fixed";
    this.stats.dom.style.left = "0";
    this.stats.dom.style.top = "0";
    document.body.appendChild(this.stats.dom);

    this.debugGui = new GUI({ title: "Engine / T02" });
    this.debugInfo = {
      pixelRatio: this.renderer.getPixelRatio(),
      drawCalls: 0,
      triangles: 0,
      geometries: 0,
      textures: 0,
    };
    this.debugGui
      .add(this.debugInfo, "pixelRatio", 0.5, 2, 0.25)
      .name("Pixel ratio")
      .onChange((value: number) => {
        this.renderer.setPixelRatio(value);
        this.resize();
      });
    this.debugGui.add(this.debugInfo, "drawCalls").name("Draw calls").listen();
    this.debugGui.add(this.debugInfo, "triangles").name("Triangles").listen();
    this.debugGui.add(this.debugInfo, "geometries").name("Geometries").listen();
    this.debugGui.add(this.debugInfo, "textures").name("Textures").listen();
  }

  private updateDebugInfo(): void {
    if (!this.debugInfo) return;
    this.debugInfo.pixelRatio = this.renderer.getPixelRatio();
    this.debugInfo.drawCalls = this.renderer.info.render.calls;
    this.debugInfo.triangles = this.renderer.info.render.triangles;
    this.debugInfo.geometries = this.renderer.info.memory.geometries;
    this.debugInfo.textures = this.renderer.info.memory.textures;
  }
}
