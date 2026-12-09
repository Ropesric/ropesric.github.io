import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  SphereGeometry,
  TubeGeometry,
  Vector3,
  Float32BufferAttribute,
} from "three";
import { createNoise2D } from "simplex-noise";
import { ensureAOUVs, loadPbrMaterial } from "../materials/PBRMaterialLoader";

const TERRAIN_SIZE = 620;
const TERRAIN_SEGMENTS = 124;
const RUNWAY_Z = 174;
const BAY_Z = 310;

function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export class CityBuilder {
  readonly group = new Group();
  readonly runwayPosition = new Vector3(0, 6.7, RUNWAY_Z);
  private readonly noise = createNoise2D(seededRandom(4317));
  private readonly ownedGeometries = new Set<BufferGeometry>();
  private readonly ownedMaterials = new Set<MeshStandardMaterial | MeshPhysicalMaterial>();
  private readonly smokePuffs: Array<{ mesh: Mesh; life: number; vel: Vector3 }> = [];
  private smokeMaterial: MeshStandardMaterial | undefined;

  async build(): Promise<void> {
    const [asphaltRoad, asphaltRunway, pavement, plaster, brick, grass, roof, bluePlaster] =
      await Promise.all([
        loadPbrMaterial("asphalt_02", this.renderer, { roughness: 0.9 }),
        loadPbrMaterial("asphalt_06", this.renderer, { repeat: [16, 2], roughness: 0.9 }),
        loadPbrMaterial("concrete_pavement_02", this.renderer, { repeat: [4, 4], roughness: 0.94 }),
        loadPbrMaterial("white_plaster_02", this.renderer, { repeat: [1.5, 1], roughness: 0.84 }),
        loadPbrMaterial("brick_wall_04", this.renderer, { repeat: [1.5, 1], roughness: 0.8 }),
        loadPbrMaterial("aerial_grass_rock", this.renderer, { roughness: 0.94 }),
        loadPbrMaterial("ceramic_roof_01", this.renderer, { repeat: [2, 2], roughness: 0.82 }),
        loadPbrMaterial("blue_plaster_wall", this.renderer, { repeat: [1.5, 1], roughness: 0.84 }),
      ]);

    [asphaltRoad, asphaltRunway, pavement, plaster, brick, grass, roof, bluePlaster].forEach(
      (material) => this.ownedMaterials.add(material),
    );
    this.addTerrain(grass);
    this.addRoadNetwork(asphaltRoad);
    this.addCity(plaster, brick, roof, bluePlaster);
    this.addBridge();
    this.addAirport(asphaltRunway, pavement);
    this.addStreetFurniture();
  }

  constructor(private readonly renderer: Parameters<typeof loadPbrMaterial>[1]) {}

  update(delta: number): void {
    for (let i = this.smokePuffs.length - 1; i >= 0; i -= 1) {
      const puff = this.smokePuffs[i];
      puff.life -= delta;
      puff.mesh.position.addScaledVector(puff.vel, delta);
      puff.vel.multiplyScalar(0.96);
      const scale = 1 + (1 - puff.life) * 2.2;
      puff.mesh.scale.setScalar(scale);
      const mat = puff.mesh.material as MeshStandardMaterial;
      mat.opacity = Math.max(0, puff.life * 0.5);
      if (puff.life <= 0) {
        this.group.remove(puff.mesh);
        puff.mesh.geometry.dispose();
        this.smokePuffs.splice(i, 1);
      }
    }
  }

  emitTireSmoke(x: number, y: number, z: number): void {
    if (!this.smokeMaterial) {
      this.smokeMaterial = new MeshStandardMaterial({
        color: "#e8e2d8",
        roughness: 1,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      });
      this.ownedMaterials.add(this.smokeMaterial);
    }
    if (this.smokePuffs.length > 40) return;
    for (const side of [-1, 1]) {
      const mat = this.smokeMaterial.clone();
      const puff = new Mesh(this.own(new SphereGeometry(1, 8, 6)), mat);
      puff.position.set(x, y, z + side * 3);
      puff.scale.setScalar(1);
      this.group.add(puff);
      this.smokePuffs.push({
        mesh: puff,
        life: 1,
        vel: new Vector3((Math.random() - 0.5) * 4, 1.5 + Math.random() * 2, side * 1.5),
      });
    }
  }

  dispose(): void {
    this.smokePuffs.forEach((puff) => {
      puff.mesh.geometry.dispose();
      (puff.mesh.material as MeshStandardMaterial).dispose();
    });
    this.smokePuffs.length = 0;
    this.ownedGeometries.forEach((geometry) => geometry.dispose());
    this.ownedMaterials.forEach((material) => material.dispose());
  }


  private terrainHeight(x: number, z: number): number {
    const inland = Math.max(0, Math.min(1, (145 - z) / 170));
    const rolling =
      this.noise(x * 0.006, z * 0.006) * 17 + this.noise(x * 0.018 + 14, z * 0.018) * 5;
    const ridgeline = Math.max(0, 1 - Math.abs(x + 55) / 270);
    const elevation = 1.2 + inland * (rolling + ridgeline * 14);
    const radius = Math.hypot(x, z) / (TERRAIN_SIZE * 0.5);
    const coastline = 0.82 + this.noise(x * 0.013 + 31, z * 0.013 - 17) * 0.055;
    const shoreline = Math.max(0, Math.min(1, (coastline - radius) / 0.12));
    const landBlend = shoreline * shoreline * (3 - 2 * shoreline);
    return -3 + (elevation + 3) * landBlend;
  }

  private own<T extends BufferGeometry>(geometry: T): T {
    this.ownedGeometries.add(geometry);
    return geometry;
  }

  private addMesh(
    geometry: BufferGeometry,
    material: MeshStandardMaterial | MeshPhysicalMaterial,
    position = new Vector3(),
    parent = this.group,
  ): Mesh {
    const mesh = new Mesh(this.own(geometry), material);
    mesh.position.copy(position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  private addTerrain(material: MeshStandardMaterial): void {
    const geometry = new BufferGeometry();
    const row = TERRAIN_SEGMENTS + 1;
    const positions = new Float32Array(row * row * 3);
    const uvs = new Float32Array(row * row * 2);
    const indices: number[] = [];

    for (let zIndex = 0; zIndex <= TERRAIN_SEGMENTS; zIndex += 1) {
      for (let xIndex = 0; xIndex <= TERRAIN_SEGMENTS; xIndex += 1) {
        const x = (xIndex / TERRAIN_SEGMENTS - 0.5) * TERRAIN_SIZE;
        const z = (zIndex / TERRAIN_SEGMENTS - 0.5) * TERRAIN_SIZE;
        const index = zIndex * row + xIndex;
        positions[index * 3] = x;
        positions[index * 3 + 1] = this.terrainHeight(x, z);
        positions[index * 3 + 2] = z;
        uvs[index * 2] = x / 70;
        uvs[index * 2 + 1] = z / 70;

        if (xIndex < TERRAIN_SEGMENTS && zIndex < TERRAIN_SEGMENTS) {
          const nextRow = index + row;
          indices.push(index, nextRow, index + 1, index + 1, nextRow, nextRow + 1);
        }
      }
    }

    geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
    geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    ensureAOUVs(geometry);

    const groundMaterial = material.clone();
    groundMaterial.color.set("#829071");
    this.ownedMaterials.add(groundMaterial);
    this.addMesh(geometry, groundMaterial, new Vector3(0, 0, 0));

    const bay = new Mesh(
      new PlaneGeometry(1600, 1300),
      new MeshPhysicalMaterial({
        color: "#244f64",
        roughness: 0.28,
        metalness: 0.12,
        clearcoat: 0.62,
        clearcoatRoughness: 0.18,
      }),
    );
    bay.rotation.x = -Math.PI / 2;
    bay.position.set(0, -2.2, BAY_Z);
    bay.receiveShadow = true;
    this.group.add(bay);
    this.ownedGeometries.add(bay.geometry);
    this.ownedMaterials.add(bay.material);
  }

  private addRoadNetwork(material: MeshStandardMaterial): void {
    const createRoad = (axis: "x" | "z", fixed: number, width: number): BufferGeometry => {
      const points = 80;
      const positions = new Float32Array((points + 1) * 2 * 3);
      const uvs = new Float32Array((points + 1) * 2 * 2);
      const indices: number[] = [];

      for (let i = 0; i <= points; i += 1) {
        const progress = i / points;
        const along = -TERRAIN_SIZE * 0.45 + progress * TERRAIN_SIZE * 0.9;
        for (let side = 0; side < 2; side += 1) {
          const offset = (side - 0.5) * width;
          const x = axis === "x" ? along : fixed + offset;
          const z = axis === "x" ? fixed + offset : along;
          const index = i * 2 + side;
          positions[index * 3] = x;
          positions[index * 3 + 1] = this.terrainHeight(x, z) + 0.35;
          positions[index * 3 + 2] = z;
          uvs[index * 2] = (progress * TERRAIN_SIZE) / 14;
          uvs[index * 2 + 1] = side;

          if (i < points) {
            const next = index + 2;
            if (side === 0) {
              if (axis === "x") {
                indices.push(index, index + 1, next, index + 1, next + 1, next);
              } else {
                indices.push(index, next, index + 1, index + 1, next, next + 1);
              }
            }
          }
        }
      }

      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
      geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      ensureAOUVs(geometry);
      return geometry;
    };

    for (let z = -162; z <= 78; z += 40) {
      this.addMesh(createRoad("x", z, z % 80 === 0 ? 9 : 6), material);
    }
    for (let x = -190; x <= 190; x += 54) {
      this.addMesh(createRoad("z", x, x % 108 === 0 ? 8 : 5), material);
    }

    const stripeMaterial = new MeshStandardMaterial({
      color: "#f6f0df",
      roughness: 0.8,
    });
    this.ownedMaterials.add(stripeMaterial);
    this.addDashedMarkings(stripeMaterial);
  }

  private addDashedMarkings(material: MeshStandardMaterial): void {
    const geometry = this.own(new BoxGeometry(3.2, 0.12, 0.18));
    const dashCount = 90;
    const dashes = new InstancedMesh(geometry, material, dashCount);
    const dummy = new Object3D();
    let index = 0;

    for (let z = -162; z <= 78 && index < dashCount; z += 40) {
      for (let x = -252; x <= 252 && index < dashCount; x += 15) {
        dummy.position.set(x, this.terrainHeight(x, z) + 0.53, z);
        dummy.updateMatrix();
        dashes.setMatrixAt(index, dummy.matrix);
        index += 1;
      }
    }
    dashes.count = index;
    dashes.instanceMatrix.needsUpdate = true;
    this.group.add(dashes);
  }

  private addCity(
    plaster: MeshStandardMaterial,
    brick: MeshStandardMaterial,
    roof: MeshStandardMaterial,
    bluePlaster: MeshStandardMaterial,
  ): void {
    const towerGeometry = ensureAOUVs(this.own(new BoxGeometry(1, 1, 1)));
    const glass = new MeshPhysicalMaterial({
      color: "#a8bbb8",
      roughness: 0.24,
      metalness: 0.56,
      clearcoat: 0.84,
      clearcoatRoughness: 0.16,
    });
    this.ownedMaterials.add(glass);

    const towers = new InstancedMesh(towerGeometry, glass, 78);
    const dummy = new Object3D();
    const towerDetails: Array<{
      x: number;
      y: number;
      z: number;
      width: number;
      height: number;
      depth: number;
    }> = [];
    let towerIndex = 0;

    for (let z = -126; z <= -6 && towerIndex < towers.count; z += 24) {
      for (let x = -102; x <= 102 && towerIndex < towers.count; x += 29) {
        const randomness = this.noise(x * 0.02, z * 0.02);
        const height = 40 + Math.abs(randomness) * 80;
        const width = 12 + Math.abs(this.noise(z, x)) * 12;
        const depth = 11 + Math.abs(this.noise(x + 23, z)) * 12;
        dummy.position.set(x, this.terrainHeight(x, z) + height / 2, z);
        dummy.scale.set(width, height, depth);
        dummy.rotation.y = this.noise(z, x + 7) * 0.12;
        dummy.updateMatrix();
        towers.setMatrixAt(towerIndex, dummy.matrix);
        towerDetails.push({
          x,
          y: this.terrainHeight(x, z),
          z,
          width,
          height,
          depth,
        });
        towers.setColorAt(
          towerIndex,
          new Color().setHSL(0.55 + randomness * 0.025, 0.16, 0.54 + Math.abs(randomness) * 0.12),
        );
        towerIndex += 1;
      }
    }
    towers.count = towerIndex;
    towers.instanceMatrix.needsUpdate = true;
    if (towers.instanceColor) towers.instanceColor.needsUpdate = true;
    towers.castShadow = true;
    towers.receiveShadow = true;
    this.group.add(towers);

    const facadeWindowMaterial = new MeshPhysicalMaterial({
      color: "#526b70",
      roughness: 0.2,
      metalness: 0.42,
      clearcoat: 0.72,
      emissive: "#304b50",
      emissiveIntensity: 0.16,
    });
    this.ownedMaterials.add(facadeWindowMaterial);
    const facadeWindows = new InstancedMesh(
      this.own(new BoxGeometry(1, 1, 0.1)),
      facadeWindowMaterial,
      12000,
    );
    let facadeWindowIndex = 0;
    for (const tower of towerDetails) {
      const rows = Math.max(3, Math.floor(tower.height / 7));
      const frontColumns = Math.max(2, Math.floor(tower.width / 5));
      const sideColumns = Math.max(2, Math.floor(tower.depth / 5));
      const floorHeight = tower.height / (rows + 1);
      for (let rowIndex = 0; rowIndex < rows; rowIndex += 1) {
        const y = tower.y + floorHeight * (rowIndex + 1);
        for (let column = 0; column < frontColumns; column += 1) {
          const x = tower.x + (column - (frontColumns - 1) / 2) * (tower.width / frontColumns);
          for (const side of [-1, 1]) {
            dummy.position.set(x, y, tower.z + side * (tower.depth / 2 + 0.08));
            dummy.scale.set(2.1, 2.8, 0.12);
            dummy.rotation.set(0, 0, 0);
            dummy.updateMatrix();
            facadeWindows.setMatrixAt(facadeWindowIndex, dummy.matrix);
            facadeWindowIndex += 1;
          }
        }
        for (let column = 0; column < sideColumns; column += 1) {
          const z = tower.z + (column - (sideColumns - 1) / 2) * (tower.depth / sideColumns);
          dummy.position.set(tower.x + tower.width / 2 + 0.08, y, z);
          dummy.scale.set(2.1, 2.8, 0.12);
          dummy.rotation.set(0, Math.PI / 2, 0);
          dummy.updateMatrix();
          facadeWindows.setMatrixAt(facadeWindowIndex, dummy.matrix);
          facadeWindowIndex += 1;
        }
      }
    }
    facadeWindows.count = facadeWindowIndex;
    facadeWindows.instanceMatrix.needsUpdate = true;
    facadeWindows.castShadow = false;
    facadeWindows.receiveShadow = true;
    this.group.add(facadeWindows);

    const houseGeometry = ensureAOUVs(this.own(new BoxGeometry(1, 1, 1)));
    const houseMaterials = [plaster, bluePlaster];
    const houseMeshes = houseMaterials.map((material) => {
      const mesh = new InstancedMesh(houseGeometry, material, 220);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
      return mesh;
    });
    const roofMaterial = roof.clone();
    roofMaterial.color.set("#8a5b4d");
    this.ownedMaterials.add(roofMaterial);
    const roofs = new InstancedMesh(
      ensureAOUVs(this.own(new ConeGeometry(0.74, 0.35, 4))),
      roofMaterial,
      220,
    );
    const windows = new InstancedMesh(
      this.own(new BoxGeometry(0.11, 0.14, 0.035)),
      new MeshStandardMaterial({ color: "#26383d", roughness: 0.25, metalness: 0.18 }),
      220 * 9,
    );
    this.ownedMaterials.add(windows.material);

    const housePalette = ["#ddab83", "#d9d1c0", "#a9c1bd", "#b96e5c", "#e7d8c0"];
    let houseIndex = 0;
    let windowIndex = 0;
    for (let z = -150; z <= 48 && houseIndex < 220; z += 22) {
      for (let x = -238; x <= 238 && houseIndex < 220; x += 24) {
        if (Math.abs(x) < 112 && z < -12) continue;
        if (Math.abs(this.noise(x * 0.08, z * 0.08)) < 0.2) continue;

        const height = 7 + Math.abs(this.noise(x, z)) * 2.8;
        const y = this.terrainHeight(x, z);
        const targetHouse = houseMeshes[houseIndex % houseMeshes.length];
        const localIndex = Math.floor(houseIndex / houseMeshes.length);
        dummy.position.set(x, y + height / 2, z);
        dummy.scale.set(10.5, height, 9.2);
        dummy.rotation.y = this.noise(z, x) * 0.08;
        dummy.updateMatrix();
        targetHouse.setMatrixAt(localIndex, dummy.matrix);
        targetHouse.setColorAt(
          localIndex,
          new Color(housePalette[houseIndex % housePalette.length]),
        );

        dummy.position.set(x, y + height + 1.7, z);
        dummy.scale.set(10.8, 8, 9.5);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        roofs.setMatrixAt(houseIndex, dummy.matrix);
        roofs.setColorAt(houseIndex, new Color("#72584a"));

        for (let floor = 0; floor < 3; floor += 1) {
          dummy.position.set(x - 2.6, y + 1.4 + floor * 2.2, z + 4.65);
          dummy.scale.set(1, 1, 1);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          windows.setMatrixAt(windowIndex, dummy.matrix);
          windowIndex += 1;
          dummy.position.x = x + 2.6;
          dummy.updateMatrix();
          windows.setMatrixAt(windowIndex, dummy.matrix);
          windowIndex += 1;
          dummy.position.x = x;
          dummy.position.y += 0.6;
          dummy.scale.set(1.7, 0.13, 1);
          dummy.updateMatrix();
          windows.setMatrixAt(windowIndex, dummy.matrix);
          windowIndex += 1;
        }
        houseIndex += 1;
      }
    }

    for (const mesh of houseMeshes) {
      mesh.count = Math.min(220, Math.ceil(houseIndex / houseMeshes.length));
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }

    roofs.count = houseIndex;
    windows.count = windowIndex;
    for (const mesh of [roofs, windows]) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }

    this.addTrees();
  }

  private addTrees(): void {
    const leavesMaterial = new MeshStandardMaterial({
      color: "#596d4d",
      roughness: 0.92,
    });
    const trunkMaterial = new MeshStandardMaterial({
      color: "#675345",
      roughness: 0.88,
    });
    this.ownedMaterials.add(leavesMaterial);
    this.ownedMaterials.add(trunkMaterial);

    const count = 280;
    const leaves = new InstancedMesh(this.own(new ConeGeometry(1, 1, 7)), leavesMaterial, count);
    const trunks = new InstancedMesh(
      this.own(new CylinderGeometry(0.12, 0.18, 1, 6)),
      trunkMaterial,
      count,
    );
    const dummy = new Object3D();

    for (let i = 0; i < count; i += 1) {
      const x = this.noise(i * 1.23, i * 4.91) * 275;
      const z = -200 + ((i * 37) % 310);
      const base = this.terrainHeight(x, z);
      const size = 1.8 + (i % 7) * 0.24;
      dummy.position.set(x, base + size * 0.56, z);
      dummy.scale.set(size, size * 1.6, size);
      dummy.updateMatrix();
      leaves.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x, base + size * 0.38, z);
      dummy.scale.set(1, size, 1);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
    }
    leaves.instanceMatrix.needsUpdate = true;
    trunks.instanceMatrix.needsUpdate = true;
    leaves.castShadow = true;
    trunks.castShadow = true;
    this.group.add(leaves, trunks);
  }

  private addBridge(): void {
    const concrete = new MeshStandardMaterial({
      color: "#aaa99c",
      roughness: 0.74,
      metalness: 0.18,
    });
    const cable = new MeshStandardMaterial({
      color: "#b1a486",
      roughness: 0.32,
      metalness: 0.75,
    });
    this.ownedMaterials.add(concrete);
    this.ownedMaterials.add(cable);

    const deck = this.addMesh(new BoxGeometry(360, 3.4, 12), concrete, new Vector3(0, 5, 118));
    deck.receiveShadow = true;

    for (const x of [-96, 96]) {
      this.addMesh(new BoxGeometry(3.2, 62, 3.2), concrete, new Vector3(x, 35, 118));
      for (const direction of [-1, 1]) {
        const cableCurve = [
          new Vector3(x, 65, 118),
          new Vector3(x + direction * 34, 33, 118),
          new Vector3(x + direction * 96, 8, 118),
          new Vector3(x + direction * 168, 7, 118),
        ];
        const curve = new CatmullRomCurve3(cableCurve);
        this.addMesh(new TubeGeometry(curve, 48, 0.34, 6, false), cable, new Vector3(0, 0, 0));
      }
    }

    const suspenderPositions = new InstancedMesh(
      this.own(new CylinderGeometry(0.12, 0.12, 1, 5)),
      cable,
      56,
    );
    const dummy = new Object3D();
    for (let index = 0; index < suspenderPositions.count; index += 1) {
      const x = -164 + index * 6;
      const towerDistance = Math.min(Math.abs(x - 96), Math.abs(x + 96));
      const height = Math.max(5, 45 - towerDistance * 0.25);
      dummy.position.set(x, 6 + height / 2, 118);
      dummy.scale.set(1, height, 1);
      dummy.updateMatrix();
      suspenderPositions.setMatrixAt(index, dummy.matrix);
    }
    suspenderPositions.instanceMatrix.needsUpdate = true;
    this.group.add(suspenderPositions);
  }

  private addAirport(asphalt: MeshStandardMaterial, pavement: MeshStandardMaterial): void {
    const runway = this.addMesh(
      ensureAOUVs(this.own(new BoxGeometry(360, 1.2, 34))),
      asphalt,
      new Vector3(0, 1.7, RUNWAY_Z),
    );
    runway.receiveShadow = true;

    const markings = new MeshStandardMaterial({
      color: "#ede7d7",
      roughness: 0.76,
    });
    const yellowMarkings = new MeshStandardMaterial({
      color: "#e8bb67",
      roughness: 0.76,
    });
    this.ownedMaterials.add(markings);
    this.ownedMaterials.add(yellowMarkings);

    const centerLine = new InstancedMesh(this.own(new BoxGeometry(7, 0.12, 0.5)), markings, 48);
    const dummy = new Object3D();
    for (let index = 0; index < centerLine.count; index += 1) {
      dummy.position.set(-164 + index * 7, 2.37, RUNWAY_Z);
      dummy.updateMatrix();
      centerLine.setMatrixAt(index, dummy.matrix);
    }
    centerLine.instanceMatrix.needsUpdate = true;
    this.group.add(centerLine);

    const lights = new InstancedMesh(
      this.own(new SphereGeometry(0.42, 8, 6)),
      new MeshStandardMaterial({
        color: "#fff2cc",
        emissive: "#ffbd6a",
        emissiveIntensity: 1.6,
        roughness: 0.24,
      }),
      84,
    );
    for (let index = 0; index < lights.count; index += 1) {
      const side = index % 2 ? 1 : -1;
      const along = Math.floor(index / 2);
      dummy.position.set(-174 + along * 8.3, 2.5, RUNWAY_Z + side * 19);
      dummy.scale.setScalar(0.72);
      dummy.updateMatrix();
      lights.setMatrixAt(index, dummy.matrix);
    }
    lights.instanceMatrix.needsUpdate = true;
    this.group.add(lights);

    const terminalMaterial = pavement.clone();
    terminalMaterial.color.set("#b6c0bd");
    this.ownedMaterials.add(terminalMaterial);
    this.addMesh(
      ensureAOUVs(this.own(new BoxGeometry(74, 11, 25))),
      terminalMaterial,
      new Vector3(-58, 8, 221),
    );
    const windows = new MeshPhysicalMaterial({
      color: "#67828a",
      roughness: 0.16,
      metalness: 0.48,
      transmission: 0.1,
      clearcoat: 0.8,
    });
    this.ownedMaterials.add(windows);
    this.addMesh(new BoxGeometry(72, 6.2, 0.3), windows, new Vector3(-58, 8, 208.3));
    this.addMesh(
      new BoxGeometry(98, 1.2, 34),
      new MeshStandardMaterial({ color: "#4b5a5d", roughness: 0.46, metalness: 0.6 }),
      new Vector3(26, 3.6, 230),
    );

    const laneLine = this.addMesh(
      new BoxGeometry(126, 0.08, 0.3),
      yellowMarkings,
      new Vector3(0, 2.38, RUNWAY_Z + 13.8),
    );
    laneLine.receiveShadow = false;
  }

  private addStreetFurniture(): void {
    const postMaterial = new MeshStandardMaterial({
      color: "#565c5a",
      roughness: 0.3,
      metalness: 0.72,
    });
    const lampMaterial = new MeshStandardMaterial({
      color: "#fff1d2",
      emissive: "#ffca80",
      emissiveIntensity: 1.1,
      roughness: 0.24,
    });
    this.ownedMaterials.add(postMaterial);
    this.ownedMaterials.add(lampMaterial);

    const posts = new InstancedMesh(
      this.own(new CylinderGeometry(0.17, 0.24, 9, 8)),
      postMaterial,
      42,
    );
    const heads = new InstancedMesh(this.own(new BoxGeometry(2.4, 0.18, 0.42)), lampMaterial, 42);
    const dummy = new Object3D();
    for (let index = 0; index < posts.count; index += 1) {
      const x = -210 + index * 10.1;
      const z = index % 2 ? -74 : 66;
      const y = this.terrainHeight(x, z);
      dummy.position.set(x, y + 4.5, z);
      dummy.updateMatrix();
      posts.setMatrixAt(index, dummy.matrix);
      dummy.position.set(x + 1, y + 9.1, z);
      dummy.rotation.z = -0.08;
      dummy.updateMatrix();
      heads.setMatrixAt(index, dummy.matrix);
      dummy.rotation.z = 0;
    }
    posts.instanceMatrix.needsUpdate = true;
    heads.instanceMatrix.needsUpdate = true;
    this.group.add(posts, heads);
  }
}
