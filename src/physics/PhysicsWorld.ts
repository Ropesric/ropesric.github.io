import RAPIER from "@dimforge/rapier3d-compat";

export class PhysicsWorld {
  private constructor(readonly world: RAPIER.World) {}

  static async create(): Promise<PhysicsWorld> {
    await RAPIER.init();
    return new PhysicsWorld(new RAPIER.World({ x: 0, y: -9.81, z: 0 }));
  }

  step(delta: number): void {
    this.world.timestep = Math.min(delta, 1 / 30);
    this.world.step();
  }

  dispose(): void {
    this.world.free();
  }
}
