import { MathUtils, PerspectiveCamera, Spherical, Vector3 } from "three";

export type CameraShot = "skyline" | "canyon" | "harbor" | "orbit" | "topdown" | "runway";

type ShotDefinition = {
  label: string;
  kicker: string;
  title: string;
  position: Vector3;
  target: Vector3;
};

type CameraInfo = {
  label: string;
  kicker: string;
  title: string;
};

type ControllerOptions = {
  onManualControl: () => void;
  onShotChange: (shot: CameraShot, info: CameraInfo) => void;
};

const SHOTS: Record<CameraShot, ShotDefinition> = {
  skyline: {
    label: "Skyline",
    kicker: "CINEMATIC CAMERA / SKYLINE",
    title: "Golden-hour skyline.",
    position: new Vector3(250, 210, 360),
    target: new Vector3(0, 34, 0),
  },
  canyon: {
    label: "Urban canyon",
    kicker: "CINEMATIC CAMERA / URBAN CANYON",
    title: "Down between the towers.",
    position: new Vector3(26, 38, 28),
    target: new Vector3(-10, 48, -92),
  },
  harbor: {
    label: "Harbor",
    kicker: "CINEMATIC CAMERA / HARBOR",
    title: "Across the bay.",
    position: new Vector3(-260, 80, 410),
    target: new Vector3(0, 20, 80),
  },
  orbit: {
    label: "Orbit",
    kicker: "CINEMATIC CAMERA / ORBIT",
    title: "A slow orbit above the city.",
    position: new Vector3(190, 155, 250),
    target: new Vector3(0, 44, 0),
  },
  topdown: {
    label: "Top-down",
    kicker: "CINEMATIC CAMERA / TOP-DOWN",
    title: "The city from above.",
    position: new Vector3(10, 420, 120),
    target: new Vector3(0, 0, 30),
  },
  runway: {
    label: "Runway",
    kicker: "CINEMATIC CAMERA / RUNWAY",
    title: "Ropesric International.",
    position: new Vector3(150, 42, 280),
    target: new Vector3(-40, 10, 174),
  },
};

export class CinematicCameraController {
  private readonly camera: PerspectiveCamera;
  private readonly keys = new Set<string>();
  private readonly spherical = new Spherical();
  private readonly offset = new Vector3();
  private readonly desiredPosition = new Vector3();
  private readonly target = new Vector3();
  private readonly desiredTarget = new Vector3();
  private currentShot: CameraShot = "skyline";
  private manual = false;
  private dragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private orbitAngle = 0;
  private transition = 1;

  constructor(
    camera: PerspectiveCamera,
    private readonly canvas: HTMLCanvasElement,
    private readonly options: ControllerOptions,
  ) {
    this.camera = camera;
    this.applyShot(this.currentShot, true);
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    this.canvas.addEventListener("pointerdown", this.onPointerDown);
    window.addEventListener("pointermove", this.onPointerMove);
    window.addEventListener("pointerup", this.onPointerUp);
    this.canvas.addEventListener("wheel", this.onWheel, { passive: false });
  }

  goToShot(shot: CameraShot): void {
    this.currentShot = shot;
    this.manual = false;
    this.transition = 0;
    this.options.onShotChange(shot, this.getInfo(shot));
    this.applyShot(shot, false);
  }

  update(delta: number, externalManual: boolean): void {
    if (externalManual) this.manual = true;
    this.transition = Math.min(1, this.transition + delta * 0.65);

    if (this.currentShot === "orbit" && !this.manual) {
      this.orbitAngle += delta * 0.08;
      const shot = SHOTS.orbit;
      this.desiredPosition.set(
        Math.cos(this.orbitAngle) * 260,
        shot.position.y,
        Math.sin(this.orbitAngle) * 260,
      );
      this.desiredTarget.copy(shot.target);
    } else if (this.manual) {
      this.updateManual(delta);
      return;
    }

    const blend = 1 - Math.exp(-delta * (this.transition < 1 ? 2.4 : 5.2));
    this.camera.position.lerp(this.desiredPosition, blend);
    this.target.lerp(this.desiredTarget, blend);
    this.camera.lookAt(this.target);
  }

  dispose(): void {
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    this.canvas.removeEventListener("pointerdown", this.onPointerDown);
    window.removeEventListener("pointermove", this.onPointerMove);
    window.removeEventListener("pointerup", this.onPointerUp);
    this.canvas.removeEventListener("wheel", this.onWheel);
  }

  private getInfo(shot: CameraShot): { label: string; kicker: string; title: string } {
    const definition = SHOTS[shot];
    return { label: definition.label, kicker: definition.kicker, title: definition.title };
  }

  private applyShot(shot: CameraShot, immediate: boolean): void {
    const definition = SHOTS[shot];
    this.desiredPosition.copy(definition.position);
    this.desiredTarget.copy(definition.target);
    if (immediate) {
      this.camera.position.copy(definition.position);
      this.target.copy(definition.target);
      this.camera.lookAt(this.target);
    }
  }

  private updateManual(delta: number): void {
    const speed = (this.keys.has("shift") ? 90 : 42) * delta;
    const forward = new Vector3();
    forward.subVectors(this.camera.position, this.target);
    forward.y = 0;
    if (forward.lengthSq() < 0.0001) forward.set(0, 0, -1);
    forward.normalize();
    const right = new Vector3().crossVectors(forward, this.camera.up).normalize();

    if (this.keys.has("w") || this.keys.has("arrowup")) this.target.addScaledVector(forward, speed);
    if (this.keys.has("s") || this.keys.has("arrowdown")) this.target.addScaledVector(forward, -speed);
    if (this.keys.has("a") || this.keys.has("arrowleft")) this.target.addScaledVector(right, -speed);
    if (this.keys.has("d") || this.keys.has("arrowright")) this.target.addScaledVector(right, speed);
    if (this.keys.has("q")) this.target.y -= speed;
    if (this.keys.has("e")) this.target.y += speed;

    const offset = new Vector3().subVectors(this.camera.position, this.target);
    this.spherical.setFromVector3(offset);
    this.camera.position.copy(this.target).add(offset);
    this.camera.lookAt(this.target);
  }

  private enterManual(): void {
    if (!this.manual) {
      this.manual = true;
      this.target.copy(SHOTS[this.currentShot].target);
      this.options.onManualControl();
    }
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    const key = event.key.toLowerCase();
    if (["w", "a", "s", "d", "q", "e", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift"].includes(key)) {
      this.keys.add(key);
      this.enterManual();
      event.preventDefault();
      return;
    }
    const shotKeys: Record<string, CameraShot> = {
      "1": "skyline",
      "2": "canyon",
      "3": "harbor",
      "4": "orbit",
      "5": "topdown",
      "6": "runway",
      c: this.currentShot,
    };
    if (shotKeys[key]) {
      this.goToShot(shotKeys[key]);
      event.preventDefault();
    }
  };

  private onKeyUp = (event: KeyboardEvent): void => {
    this.keys.delete(event.key.toLowerCase());
  };

  private onPointerDown = (event: PointerEvent): void => {
    this.dragging = true;
    this.lastPointerX = event.clientX;
    this.lastPointerY = event.clientY;
    this.canvas.setPointerCapture(event.pointerId);
    this.enterManual();
  };

  private onPointerMove = (event: PointerEvent): void => {
    if (!this.dragging) return;
    const dx = event.clientX - this.lastPointerX;
    const dy = event.clientY - this.lastPointerY;
    this.lastPointerX = event.clientX;
    this.lastPointerY = event.clientY;
    this.orbit(dx * 0.005, dy * 0.005);
  };

  private onPointerUp = (event: PointerEvent): void => {
    this.dragging = false;
    if (this.canvas.hasPointerCapture(event.pointerId)) {
      this.canvas.releasePointerCapture(event.pointerId);
    }
  };

  private onWheel = (event: WheelEvent): void => {
    this.enterManual();
    const distance = MathUtils.clamp(this.camera.position.distanceTo(this.target) * (1 + event.deltaY * 0.001), 5, 900);
    const offset = this.camera.position.clone().sub(this.target);
    offset.setLength(distance);
    this.camera.position.copy(this.target).add(offset);
    this.camera.lookAt(this.target);
    event.preventDefault();
  };

  private orbit(deltaTheta: number, deltaPhi: number): void {
    const offset = new Vector3().subVectors(this.camera.position, this.target);
    this.spherical.setFromVector3(offset);
    this.spherical.theta += deltaTheta;
    this.spherical.phi = MathUtils.clamp(this.spherical.phi + deltaPhi, 0.08, Math.PI - 0.08);
    const newOffset = new Vector3().setFromSpherical(this.spherical);
    this.camera.position.copy(this.target).add(newOffset);
    this.camera.lookAt(this.target);
  }
}
