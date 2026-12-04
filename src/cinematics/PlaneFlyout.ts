import gsap from "gsap";
import { Vector3 } from "three";
import type { ArrivalAircraft } from "../world/ArrivalAircraft";

export type PlaneLivery = "coral" | "blue" | "sunset";

export class PlaneFlyout {
  private timeline: gsap.core.Timeline | undefined;
  private flash: HTMLElement | undefined;
  private running = false;

  constructor(
    private readonly aircraft: ArrivalAircraft,
    private readonly livery: PlaneLivery,
    private readonly reducedMotion = false,
  ) {}

  get active(): boolean {
    return this.running;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.aircraft.setLivery(this.livery);
    this.aircraft.group.scale.setScalar(this.reducedMotion ? 1 : 0.25);
    this.aircraft.group.position.set(0, 120, this.reducedMotion ? 0 : -500);
    this.aircraft.group.rotation.set(0, Math.PI, 0, "YXZ");

    if (this.reducedMotion) {
      this.running = false;
      return;
    }

    this.flash = document.createElement("div");
    this.flash.setAttribute("aria-hidden", "true");
    this.flash.style.position = "fixed";
    this.flash.style.inset = "0";
    this.flash.style.zIndex = "9998";
    this.flash.style.pointerEvents = "none";
    this.flash.style.background = "#fff4dc";
    this.flash.style.opacity = "0";
    document.body.appendChild(this.flash);

    this.timeline = gsap.timeline({
      onComplete: () => {
        this.running = false;
        this.flash?.remove();
        this.flash = undefined;
      },
    });
    this.timeline
      .to(this.aircraft.group.scale, {
        x: 1.35,
        y: 1.35,
        z: 1.35,
        duration: 3,
        ease: "power2.in",
      })
      .to(
        this.aircraft.group.position,
        {
          z: 420,
          y: 92,
          duration: 3,
          ease: "power2.in",
        },
        0,
      )
      .to(
        this.aircraft.group.rotation,
        {
          z: -0.28,
          duration: 0.75,
          yoyo: true,
          repeat: 1,
          ease: "sine.inOut",
        },
        0,
      )
      .to(this.flash, { opacity: 0.78, duration: 0.08, ease: "none" }, 2.45)
      .to(this.flash, { opacity: 0, duration: 0.45, ease: "power1.out" }, 2.53);
  }

  stop(): void {
    this.timeline?.kill();
    this.timeline = undefined;
    this.running = false;
    this.flash?.remove();
    this.flash = undefined;
  }

  setCameraTarget(target: Vector3): Vector3 {
    return target.set(0, 70, 120);
  }
}
