import gsap from "gsap";
import {
  BoxGeometry,
  BufferGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  Vector3,
  type PerspectiveCamera,
} from "three";
import type { Engine } from "../core/Engine";
import type { CabinInterior } from "../world/CabinInterior";
import type { BaseScene } from "./BaseScene";

export class CabinScene implements BaseScene {
  readonly name = "cabin";
  private readonly exterior = new Group();
  private readonly clouds = new Group();
  private readonly geometries = new Set<BufferGeometry>();
  private readonly materials = new Set<MeshBasicMaterial | MeshStandardMaterial>();
  private wipeTriggered = false;

  constructor(
    private readonly engine: Engine,
    private readonly cabin: CabinInterior,
  ) {}

  async load(): Promise<void> {
    const wingGeometry = this.own(new BoxGeometry(38, 1.1, 8));
    const wingMaterial = new MeshStandardMaterial({
      color: "#d5d9d4",
      roughness: 0.38,
      metalness: 0.38,
    });
    this.materials.add(wingMaterial);
    const wing = new Mesh(wingGeometry, wingMaterial);
    wing.position.set(0, -5.8, -18);
    wing.rotation.z = -0.08;
    wing.castShadow = true;
    this.exterior.add(wing);

    const cloudGeometry = this.own(new SphereGeometry(7, 10, 7));
    const cloudMaterial = new MeshBasicMaterial({
      color: "#eef3f1",
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    });
    this.materials.add(cloudMaterial);

    for (let index = 0; index < 18; index += 1) {
      const cloud = new Mesh(cloudGeometry, cloudMaterial);
      cloud.position.set(-70 + (index % 6) * 28, -20 + (index % 5) * 10, -82 - (index % 3) * 24);
      cloud.scale.setScalar(0.7 + (index % 4) * 0.22);
      this.clouds.add(cloud);
    }

    this.exterior.add(this.clouds);
    this.cabin.group.add(this.exterior);
  }

  enter(): void {
    this.cabin.group.visible = true;
  }

  update(delta: number, elapsed: number, now: number): void {
    this.clouds.position.x = Math.sin(now * 0.00008 + elapsed) * 3;
    this.clouds.position.y = Math.sin(now * 0.00012) * 0.8;
    this.exterior.rotation.z = Math.sin(now * 0.00035) * 0.002;
  }

  exit(): void {
    this.cabin.group.visible = false;
  }

  dispose(): void {
    this.cabin.group.remove(this.exterior);
    this.geometries.forEach((geometry) => geometry.dispose());
    this.materials.forEach((material) => material.dispose());
  }

  applyFrame(
    camera: PerspectiveCamera,
    cameraPosition: Vector3,
    lookTarget: Vector3,
    now: number,
  ): void {
    cameraPosition.x += Math.sin(now * 0.0007) * 0.18;
    cameraPosition.y += Math.sin(now * 0.0009) * 0.09;
    camera.position.lerp(cameraPosition, 1);
    camera.lookAt(lookTarget);
  }

  triggerCloudWipe(): void {
    if (this.wipeTriggered) return;
    this.wipeTriggered = true;
    const wipe = document.createElement("div");
    wipe.setAttribute("aria-hidden", "true");
    wipe.style.position = "fixed";
    wipe.style.inset = "0";
    wipe.style.zIndex = "9997";
    wipe.style.pointerEvents = "none";
    wipe.style.background =
      "radial-gradient(circle at 50% 48%, rgba(255,255,255,.96) 0%, rgba(230,238,238,.82) 38%, rgba(180,198,202,.28) 72%, transparent 100%)";
    wipe.style.opacity = "0";
    document.body.appendChild(wipe);
    gsap
      .timeline({
        onComplete: () => wipe.remove(),
      })
      .to(wipe, { opacity: 1, duration: 0.38, ease: "power2.out" })
      .to(wipe, { opacity: 0, duration: 0.62, ease: "power2.in" }, "+=0.12");
  }

  private own<T extends BufferGeometry>(geometry: T): T {
    this.geometries.add(geometry);
    return geometry;
  }
}
