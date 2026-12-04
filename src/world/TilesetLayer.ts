import { TilesRenderer } from "3d-tiles-renderer/three";
import type { Camera, Scene, WebGLRenderer } from "three";

export class TilesetLayer {
  private readonly tiles: TilesRenderer;

  constructor(
    relativeTilesetUrl: string,
    private readonly scene: Scene,
    private readonly camera: Camera,
    private readonly renderer: WebGLRenderer,
  ) {
    this.tiles = new TilesRenderer(
      new URL(relativeTilesetUrl, document.baseURI).href,
    );
    this.tiles.setCamera(camera);
    this.tiles.setResolutionFromRenderer(camera, renderer);
    this.scene.add(this.tiles.group);
  }

  update(): void {
    this.tiles.setResolutionFromRenderer(this.camera, this.renderer);
    this.tiles.update();
  }

  dispose(): void {
    this.scene.remove(this.tiles.group);
    this.tiles.dispose();
  }
}
