import {
  BoxGeometry,
  BufferGeometry,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Group,
  Vector3,
} from "three";
import type { Engine } from "../core/Engine";
import type { Assets } from "../core/Assets";
import type { TimeOfDay } from "../core/Variations";
import type { BaseScene } from "./BaseScene";
import { SkyAndTime } from "../world/SkyAndTime";

export class CityScene implements BaseScene {
  readonly name = "city";
  private readonly group = new Group();
  private readonly geometries: BufferGeometry[] = [];
  private readonly materials: MeshStandardMaterial[] = [];
  private loaded = false;
  private skyAndTime: SkyAndTime | undefined;

  constructor(
    private readonly engine: Engine,
    private readonly assets?: Assets,
    private readonly timeOfDay: TimeOfDay = "golden-hour",
  ) {}

  async load(): Promise<void> {
    if (this.loaded) return;

    this.skyAndTime = new SkyAndTime(this.engine.scene, this.timeOfDay);
    this.skyAndTime.apply();

    const groundMaterial = new MeshStandardMaterial({
      color: "#4f6962",
      roughness: 0.92,
    });
    const buildingMaterial = new MeshStandardMaterial({
      color: "#d9d6c8",
      roughness: 0.72,
    });
    this.materials.push(groundMaterial, buildingMaterial);

    const groundGeometry = new PlaneGeometry(220, 220);
    this.geometries.push(groundGeometry);
    const ground = new Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.group.add(ground);

    for (let x = -72; x <= 72; x += 24) {
      for (let z = -72; z <= 72; z += 24) {
        if (Math.abs(x) < 24 && Math.abs(z) < 24) continue;
        const width = 12;
        const height = 10 + ((Math.abs(x) + Math.abs(z)) % 24);
        const depth = 12;
        const geometry = new BoxGeometry(width, height, depth);
        this.geometries.push(geometry);
        const building = new Mesh(geometry, buildingMaterial);
        building.position.set(x, height / 2, z);
        building.castShadow = true;
        building.receiveShadow = true;
        this.group.add(building);
      }
    }

    if (this.assets) {
      const lampAsset = await this.assets.loadGLTF("models/street_lamp_01/street_lamp_01_1k.glb");
      const lamp = lampAsset.scene.clone(true);
      lamp.position.set(18, 0, 18);
      lamp.scale.setScalar(4);
      lamp.traverse((object) => {
        if ("castShadow" in object) object.castShadow = true;
        if ("receiveShadow" in object) object.receiveShadow = true;
      });
      this.group.add(lamp);
    }

    this.engine.scene.add(this.group);
    this.engine.camera.position.set(80, 48, 96);
    this.engine.camera.lookAt(new Vector3(0, 12, 0));
    this.loaded = true;
  }

  enter(): void {
    this.group.visible = true;
  }

  update(delta: number, _elapsed: number, _now: number): void {
    this.group.rotation.y += delta * 0.025;
  }

  exit(): void {
    this.group.visible = false;
  }

  dispose(): void {
    this.engine.scene.remove(this.group);
    this.skyAndTime?.dispose();
    this.geometries.forEach((geometry) => geometry.dispose());
    this.materials.forEach((material) => material.dispose());
    this.loaded = false;
  }
}
