import {
  BoxGeometry,
  BufferGeometry,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  TorusGeometry,
  Vector3,
  type WebGLRenderer,
} from "three";
import { loadPbrMaterial } from "../materials/PBRMaterialLoader";

export class CabinInterior {
  readonly group = new Group();
  private readonly geometries = new Set<BufferGeometry>();
  private readonly materials = new Set<MeshStandardMaterial | MeshPhysicalMaterial>();

  constructor(
    private readonly position: Vector3,
    private readonly heading: number,
  ) {
    this.group.position.copy(position);
    this.group.rotation.y = heading;
  }

  async build(renderer: WebGLRenderer): Promise<void> {
    const wall = await loadPbrMaterial("painted_plaster_wall", renderer, { roughness: 0.82, repeat: [2, 2] });
    const floor = await loadPbrMaterial("wood_floor_deck", renderer, { roughness: 0.68, repeat: [4, 4] });
    this.materials.add(wall);
    this.materials.add(floor);

    this.addBox(new Vector3(0, 8, -12), new Vector3(26, 5, 1.5), wall);
    this.addBox(new Vector3(0, -8, -12), new Vector3(26, 5, 1.5), wall);
    this.addBox(new Vector3(-11.5, 0, -12), new Vector3(4, 16, 1.5), wall);
    this.addBox(new Vector3(11.5, 0, -12), new Vector3(4, 16, 1.5), wall);
    this.addBox(new Vector3(0, 0, -16), new Vector3(26, 16, 1.5), wall);
    this.addBox(new Vector3(0, 7.5, 0), new Vector3(26, 0.4, 28), wall);
    this.addBox(new Vector3(0, -6.5, 0), new Vector3(26, 0.4, 28), floor);

    const frameMat = new MeshPhysicalMaterial({ color: "#f3e6c8", roughness: 0.34, metalness: 0.1 });
    const innerMat = new MeshPhysicalMaterial({ color: "#d9c9a6", roughness: 0.4, metalness: 0.1 });
    this.materials.add(frameMat);
    this.materials.add(innerMat);

    const outer = new Mesh(this.own(new TorusGeometry(4.5, 0.85, 20, 72)), frameMat);
    outer.scale.set(0.95, 0.75, 1);
    outer.position.set(0, 0.5, -11.2);
    outer.castShadow = true;
    this.group.add(outer);

    const inner = new Mesh(this.own(new TorusGeometry(4.0, 0.15, 16, 72)), innerMat);
    inner.scale.set(0.95, 0.75, 1);
    inner.position.set(0, 0.5, -10.45);
    this.group.add(inner);

    const glass = new Mesh(
      this.own(new BoxGeometry(7.5, 7.5, 0.12)),
      new MeshPhysicalMaterial({
        color: "#bfe6f5",
        roughness: 0.08,
        metalness: 0.02,
        transmission: 0.6,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
      }),
    );
    this.materials.add(glass.material);
    glass.position.set(0, 0.5, -10.7);
    this.group.add(glass);

    const seatMat = new MeshStandardMaterial({ color: "#3b4a52", roughness: 0.9 });
    this.materials.add(seatMat);
    for (const side of [-1, 1]) {
      this.addBox(new Vector3(side * 9.5, -4.5, 2.8), new Vector3(5.5, 1.4, 11), wall);
      const back = this.addBox(new Vector3(side * 9.5, -1.0, 5.5), new Vector3(5.2, 6.0, 1.8), wall);
      back.rotation.x = -0.15;
      this.addBox(new Vector3(side * 9.5, -3.3, 4.2), new Vector3(5.4, 1.2, 3.4), wall);
      this.addBox(new Vector3(side * 9.5, -3.6, 2.8), new Vector3(1.2, 0.6, 11), wall);
      this.addBox(new Vector3(side * 9.5, 2.8, 5.8), new Vector3(4.8, 2.2, 1.2), seatMat);
    }

    for (const side of [-1, 1]) {
      this.addBox(new Vector3(side * 9.5, 7.0, 0), new Vector3(4, 1.2, 24), wall);
    }
  }

  private addBox(position: Vector3, size: Vector3, material: MeshStandardMaterial | MeshPhysicalMaterial): Mesh {
    const mesh = new Mesh(this.own(new BoxGeometry(size.x, size.y, size.z)), material);
    mesh.position.copy(position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    return mesh;
  }

  cameraPosition(localZ: number, target = new Vector3()): Vector3 {
    return this.group.localToWorld(target.set(0, 1.5, localZ));
  }

  windowCenter(target = new Vector3()): Vector3 {
    return this.group.localToWorld(target.set(0, 0.5, -10.75));
  }

  dispose(): void {
    this.geometries.forEach((geometry) => geometry.dispose());
    this.materials.forEach((material) => material.dispose());
  }

  private own<T extends BufferGeometry>(geometry: T): T {
    this.geometries.add(geometry);
    return geometry;
  }
}
