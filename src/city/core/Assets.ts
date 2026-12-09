import { Texture, TextureLoader, type WebGLRenderer } from "three";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";

export const ASSET_PROGRESS_EVENT = "assets:progress";

export interface AssetProgressDetail {
  url: string;
  loaded: number;
  total: number;
  progress: number;
}

export class Assets {
  readonly gltfLoader = new GLTFLoader();
  readonly textureLoader = new TextureLoader();
  readonly dracoLoader = new DRACOLoader();
  readonly ktx2Loader: KTX2Loader;
  private readonly cache = new Map<string, unknown>();
  private readonly promises = new Map<string, Promise<unknown>>();

  constructor(renderer: WebGLRenderer) {
    const base = new URL(import.meta.env.BASE_URL, window.location.origin);
    const dracoPath = new URL("draco/gltf/", base).href;
    const basisPath = new URL("basis/", base).href;

    this.dracoLoader.setDecoderPath(dracoPath);
    this.gltfLoader.setDRACOLoader(this.dracoLoader);
    this.ktx2Loader = new KTX2Loader();
    this.ktx2Loader.setTranscoderPath(basisPath);
    this.ktx2Loader.detectSupport(renderer);
  }

  resolveUrl(url: string): string {
    if (/^(?:https?:)?\/\//i.test(url) || url.startsWith("data:")) return url;
    const base = new URL(import.meta.env.BASE_URL, window.location.origin);
    return new URL(url.replace(/^\/+/, ""), base).href;
  }

  loadGLTF(url: string): Promise<GLTF> {
    return this.loadCached<GLTF>(url, () => {
      const resolved = this.resolveUrl(url);
      return new Promise<GLTF>((resolve, reject) => {
        this.gltfLoader.load(
          resolved,
          resolve,
          (event) => this.emitProgress(resolved, event.loaded, event.total),
          reject,
        );
      });
    });
  }

  loadKTX2(url: string): Promise<Texture> {
    return this.loadCached<Texture>(url, () => {
      const resolved = this.resolveUrl(url);
      return new Promise<Texture>((resolve, reject) => {
        this.ktx2Loader.load(
          resolved,
          resolve,
          (event) => this.emitProgress(resolved, event.loaded, event.total),
          reject,
        );
      });
    });
  }

  loadTexture(url: string): Promise<Texture> {
    return this.loadCached<Texture>(url, () => {
      const resolved = this.resolveUrl(url);
      return new Promise<Texture>((resolve, reject) => {
        this.textureLoader.load(
          resolved,
          resolve,
          (event) => this.emitProgress(resolved, event.loaded, event.total),
          reject,
        );
      });
    });
  }

  clear(url?: string): void {
    if (url) {
      const resolved = this.resolveUrl(url);
      this.promises.delete(resolved);
      this.cache.delete(resolved);
      return;
    }
    this.promises.clear();
    this.cache.clear();
  }

  dispose(): void {
    this.cache.forEach((value) => {
      if (value instanceof Texture) value.dispose();
    });
    this.cache.clear();
    this.promises.clear();
    this.dracoLoader.dispose();
    this.ktx2Loader.dispose();
  }

  private loadCached<T>(url: string, create: () => Promise<T>): Promise<T> {
    const resolved = this.resolveUrl(url);
    const cached = this.cache.get(resolved);
    if (cached) return Promise.resolve(cached as T);

    const pending = this.promises.get(resolved);
    if (pending) return pending as Promise<T>;

    const promise = create().then((value) => {
      this.cache.set(resolved, value);
      this.promises.delete(resolved);
      return value;
    });
    this.promises.set(resolved, promise);
    return promise;
  }

  private emitProgress(url: string, loaded: number, total: number): void {
    const progress = total > 0 ? loaded / total : 0;
    window.dispatchEvent(
      new CustomEvent<AssetProgressDetail>(ASSET_PROGRESS_EVENT, {
        detail: { url, loaded, total, progress },
      }),
    );
  }
}
