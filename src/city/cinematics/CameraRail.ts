import gsap from "gsap";
import { CatmullRomCurve3, PerspectiveCamera, Vector3 } from "three";

export interface CameraRailShot {
  duration: number;
  easing: string;
  cameraPoints: readonly (readonly [number, number, number])[];
  lookPoints: readonly (readonly [number, number, number])[];
}

export class CameraRail {
  private readonly positionCurve: CatmullRomCurve3;
  private readonly lookCurve: CatmullRomCurve3;
  private timeline: gsap.core.Timeline | undefined;
  private running = false;
  private progress = { value: 0 };

  constructor(
    private readonly camera: PerspectiveCamera,
    private readonly shot: CameraRailShot,
    private readonly reducedMotion = false,
  ) {
    this.positionCurve = new CatmullRomCurve3(
      shot.cameraPoints.map(([x, y, z]) => new Vector3(x, y, z)),
    );
    this.lookCurve = new CatmullRomCurve3(shot.lookPoints.map(([x, y, z]) => new Vector3(x, y, z)));
  }

  get active(): boolean {
    return this.running;
  }

  start(): void {
    if (this.reducedMotion) {
      this.progress.value = 1;
      this.apply();
      return;
    }

    this.running = true;
    this.progress.value = 0;
    this.apply();
    this.timeline = gsap.timeline({
      onComplete: () => {
        this.running = false;
      },
    });
    this.timeline.to(this.progress, {
      value: 1,
      duration: this.shot.duration,
      ease: this.shot.easing,
      onUpdate: () => this.apply(),
    });
  }

  apply(target = this.camera): void {
    const position = this.positionCurve.getPointAt(this.progress.value);
    const lookAt = this.lookCurve.getPointAt(this.progress.value);
    target.position.copy(position);
    target.lookAt(lookAt);
  }

  skip(): void {
    this.timeline?.kill();
    this.timeline = undefined;
    this.progress.value = 1;
    this.running = false;
    this.apply();
  }

  dispose(): void {
    this.timeline?.kill();
    this.timeline = undefined;
    this.running = false;
  }
}
