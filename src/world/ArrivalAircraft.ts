import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";

export class ArrivalAircraft {
  readonly group = new Group();
  private readonly gear = new Group();
  private readonly wheels: Mesh[] = [];
  private readonly ownedGeometries = new Set<BufferGeometry>();
  private readonly ownedMaterials = new Set<MeshStandardMaterial | MeshPhysicalMaterial>();
  private fuselagePaint: MeshPhysicalMaterial | undefined;
  private liveryPaint: MeshStandardMaterial | undefined;

  constructor() {
    const fuselagePaint = new MeshPhysicalMaterial({
      color: "#e9ece8",
      roughness: 0.28,
      metalness: 0.24,
      clearcoat: 0.55,
      clearcoatRoughness: 0.18,
    });
    const wingPaint = new MeshPhysicalMaterial({
      color: "#c5cbc8",
      roughness: 0.32,
      metalness: 0.42,
      clearcoat: 0.35,
    });
    const engineMetal = new MeshStandardMaterial({
      color: "#8f9692",
      roughness: 0.24,
      metalness: 0.82,
    });
    const coral = new MeshStandardMaterial({
      color: "#c86f54",
      roughness: 0.34,
      metalness: 0.18,
    });
    const darkGlass = new MeshPhysicalMaterial({
      color: "#223941",
      roughness: 0.12,
      metalness: 0.35,
      clearcoat: 0.85,
      clearcoatRoughness: 0.1,
    });
    const gearMetal = new MeshStandardMaterial({
      color: "#717a79",
      roughness: 0.28,
      metalness: 0.78,
    });
    const tireMaterial = new MeshStandardMaterial({
      color: "#202323",
      roughness: 0.91,
      metalness: 0.02,
    });
    this.ownedMaterials.add(fuselagePaint);
    this.ownedMaterials.add(wingPaint);
    this.ownedMaterials.add(engineMetal);
    this.ownedMaterials.add(coral);
    this.ownedMaterials.add(darkGlass);
    this.ownedMaterials.add(gearMetal);
    this.ownedMaterials.add(tireMaterial);
    this.fuselagePaint = fuselagePaint;
    this.liveryPaint = coral;

    this.addMesh(this.createFuselage(), fuselagePaint);
    this.addMesh(this.createMainWing(), wingPaint, new Vector3(0, -0.15, 0));
    this.addMesh(this.createTailWing(), wingPaint, new Vector3(-15, 0.3, 0));
    this.addMesh(this.createVerticalTail(), coral, new Vector3(-16.8, 1.1, 0));

    const cabinWindows = this.own(new SphereGeometry(0.22, 10, 8));
    for (let side = -1; side <= 1; side += 2) {
      for (let index = 0; index < 14; index += 1) {
        const x = -13 + index * 1.85;
        const window = this.addMesh(cabinWindows, darkGlass);
        window.position.set(x, 0.84, side * 1.53);
        window.scale.set(1.1, 0.68, 0.32);
      }

      const cockpit = this.addMesh(this.own(new BoxGeometry(2.2, 0.62, 0.12)), darkGlass);
      cockpit.position.set(15.1, 1.06, side * 1.13);
      cockpit.rotation.y = side * 0.2;
    }

    this.addLivery(fuselagePaint, coral);
    this.addEngines(engineMetal, darkGlass);
    this.addLandingGear(gearMetal, tireMaterial);
    this.gear.visible = false;
    this.group.add(this.gear);
    this.addLights();
  }

  setPose(position: Vector3, heading: number, pitch = 0, bank = 0, gearDown = false): void {
    this.group.position.copy(position);
    this.group.rotation.set(bank, heading, pitch, "YXZ");
    this.gear.visible = gearDown;
  }

  setLivery(livery: "coral" | "blue" | "sunset"): void {
    if (this.liveryPaint) {
      this.liveryPaint.color.set(
        livery === "blue" ? "#4b82a4" : livery === "sunset" ? "#e19a54" : "#c86f54",
      );
    }
    if (this.fuselagePaint) {
      this.fuselagePaint.color.set(
        livery === "blue" ? "#dde8ea" : livery === "sunset" ? "#f2d8bd" : "#e9ece8",
      );
    }
  }

  animate(time: number): void {
    this.wheels.forEach((wheel) => {
      wheel.rotation.x = time * 0.0006;
    });
  }

  dispose(): void {
    this.ownedGeometries.forEach((geometry) => geometry.dispose());
    this.ownedMaterials.forEach((material) => material.dispose());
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

  private createFuselage(): BufferGeometry {
    const profile: Array<[number, number, number]> = [
      [-21, 0.08, 0.08],
      [-19.5, 0.55, 0.52],
      [-16, 1.1, 1.08],
      [-11, 1.55, 1.49],
      [-4, 1.86, 1.74],
      [4, 1.9, 1.78],
      [10, 1.68, 1.56],
      [14, 1.24, 1.16],
      [17, 0.68, 0.64],
      [19, 0.04, 0.04],
    ];
    const radialSegments = 48;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    profile.forEach(([x, radiusY, radiusZ], ring) => {
      for (let segment = 0; segment <= radialSegments; segment += 1) {
        const angle = (segment / radialSegments) * Math.PI * 2;
        positions.push(x, Math.sin(angle) * radiusY, Math.cos(angle) * radiusZ);
        uvs.push(ring / (profile.length - 1), segment / radialSegments);

        if (ring < profile.length - 1 && segment < radialSegments) {
          const current = ring * (radialSegments + 1) + segment;
          const nextRing = current + radialSegments + 1;
          indices.push(current, nextRing, current + 1, current + 1, nextRing, nextRing + 1);
        }
      }
    });

    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
    geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }

  private createMainWing(): ExtrudeGeometry {
    const shape = new Shape();
    shape.moveTo(4, -5.2);
    shape.lineTo(-7.8, -29);
    shape.lineTo(-13.2, -29);
    shape.lineTo(-5.4, -5.2);
    shape.lineTo(-5.4, 5.2);
    shape.lineTo(-13.2, 29);
    shape.lineTo(-7.8, 29);
    shape.lineTo(4, 5.2);
    shape.closePath();

    const geometry = new ExtrudeGeometry(shape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.12,
      bevelThickness: 0.08,
      curveSegments: 8,
    });
    geometry.translate(0, 0, -0.21);
    geometry.rotateX(-Math.PI / 2);
    geometry.computeVertexNormals();
    return geometry;
  }

  private createTailWing(): ExtrudeGeometry {
    const shape = new Shape();
    shape.moveTo(1.2, -2.4);
    shape.lineTo(-3.7, -11);
    shape.lineTo(-6.5, -11);
    shape.lineTo(-3.1, -2.4);
    shape.lineTo(-3.1, 2.4);
    shape.lineTo(-6.5, 11);
    shape.lineTo(-3.7, 11);
    shape.lineTo(1.2, 2.4);
    shape.closePath();

    const geometry = new ExtrudeGeometry(shape, {
      depth: 0.3,
      bevelEnabled: true,
      bevelSegments: 1,
      bevelSize: 0.08,
      bevelThickness: 0.06,
    });
    geometry.translate(0, 0, -0.15);
    geometry.rotateX(-Math.PI / 2);
    return geometry;
  }

  private createVerticalTail(): ExtrudeGeometry {
    const shape = new Shape();
    shape.moveTo(-20, 0.6);
    shape.lineTo(-17.4, 7.8);
    shape.lineTo(-14.1, 8.7);
    shape.lineTo(-14.9, 1.9);
    shape.lineTo(-10.6, 0.2);
    shape.lineTo(-10.6, -0.4);
    shape.closePath();
    return new ExtrudeGeometry(shape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.1,
      bevelThickness: 0.08,
    });
  }

  private addLivery(fuselagePaint: MeshPhysicalMaterial, coral: MeshStandardMaterial): void {
    const stripe = this.addMesh(
      this.own(new BoxGeometry(21, 0.13, 0.08)),
      coral,
      new Vector3(0, -0.88, 1.72),
    );
    stripe.castShadow = false;
    const wingStripe = this.addMesh(
      this.own(new BoxGeometry(9, 0.08, 0.16)),
      coral,
      new Vector3(-2, 0.09, 17),
    );
    wingStripe.castShadow = false;

    const registration = new MeshStandardMaterial({
      color: "#293338",
      roughness: 0.48,
      metalness: 0.08,
    });
    this.ownedMaterials.add(registration);
    this.addMesh(
      this.own(new BoxGeometry(3.2, 0.08, 0.035)),
      registration,
      new Vector3(-13, 1.48, 1.48),
    );
    void fuselagePaint;
  }

  private addEngines(engineMetal: MeshStandardMaterial, darkGlass: MeshPhysicalMaterial): void {
    for (const side of [-1, 1]) {
      const nacelleProfile = [
        new Vector2(1.4, -3.1),
        new Vector2(1.75, -2.3),
        new Vector2(1.8, 1.8),
        new Vector2(1.48, 3.1),
      ];
      const nacelle = this.addMesh(
        this.own(new LatheGeometry(nacelleProfile, 32)),
        engineMetal,
        new Vector3(-1.6, -2.25, side * 10.1),
      );
      nacelle.rotation.z = -Math.PI / 2;

      const intake = this.addMesh(
        this.own(new TorusGeometry(1.5, 0.12, 12, 32)),
        darkGlass,
        new Vector3(1.46, -2.25, side * 10.1),
      );
      intake.rotation.y = Math.PI / 2;

      const exhaust = this.addMesh(
        this.own(new CylinderGeometry(0.94, 1.12, 0.35, 24, 1, true)),
        engineMetal,
        new Vector3(-4.75, -2.25, side * 10.1),
      );
      exhaust.rotation.z = Math.PI / 2;
    }
  }

  private addLandingGear(
    gearMetal: MeshStandardMaterial,
    tireMaterial: MeshStandardMaterial,
  ): void {
    const wheelGeometry = this.own(new TorusGeometry(0.65, 0.22, 12, 20));
    for (const x of [-4.3, -3.2]) {
      for (const side of [-1, 1]) {
        const strut = this.addMesh(
          this.own(new CylinderGeometry(0.12, 0.16, 2.4, 8)),
          gearMetal,
          new Vector3(x, -3.1, side * 3.8),
          this.gear,
        );
        strut.rotation.z = 0.1;
        const wheel = this.addMesh(
          wheelGeometry,
          tireMaterial,
          new Vector3(x - 0.2, -4.3, side * 4.1),
          this.gear,
        );
        wheel.rotation.y = Math.PI / 2;
        this.wheels.push(wheel);
      }
    }

    const noseStrut = this.addMesh(
      this.own(new CylinderGeometry(0.14, 0.18, 2.2, 8)),
      gearMetal,
      new Vector3(12.2, -3.0, 0),
      this.gear,
    );
    noseStrut.rotation.z = -0.08;
    const noseWheel = this.addMesh(
      this.own(new TorusGeometry(0.48, 0.17, 12, 18)),
      tireMaterial,
      new Vector3(12.2, -4.15, 0),
      this.gear,
    );
    noseWheel.rotation.y = Math.PI / 2;
    this.wheels.push(noseWheel);
  }

  private addLights(): void {
    const red = new MeshStandardMaterial({
      color: "#d85343",
      emissive: "#ef352a",
      emissiveIntensity: 1.8,
      side: DoubleSide,
    });
    const green = new MeshStandardMaterial({
      color: "#75ab76",
      emissive: "#33c56b",
      emissiveIntensity: 1.8,
      side: DoubleSide,
    });
    const white = new MeshStandardMaterial({
      color: "#fff0ce",
      emissive: "#fff0ce",
      emissiveIntensity: 2,
    });
    this.ownedMaterials.add(red);
    this.ownedMaterials.add(green);
    this.ownedMaterials.add(white);

    this.addMesh(this.own(new SphereGeometry(0.28, 8, 8)), red, new Vector3(-8, -0.15, -28));
    this.addMesh(this.own(new SphereGeometry(0.28, 8, 8)), green, new Vector3(-8, -0.15, 28));
    this.addMesh(this.own(new SphereGeometry(0.3, 8, 8)), white, new Vector3(18, 0, 0));
  }
}
