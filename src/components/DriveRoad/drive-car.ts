// <drive-car>: measures the real stops, rebuilds the car path and its keyframes in px, flips the car with
// scroll direction and pauses off-screen. No inline script. Does nothing without scroll timelines or with
// reduced motion (the static parked car stays). T6 adds the fallback for browsers without scroll timelines.
import { buildPath, bandForWidth } from "./path";
import { keyframesToCss, laneHeight, pieceVars } from "./keyframes-css";
import { anchorsFromMeasure, directionFromScroll, scaleKeyframesX } from "./drive-car-measure";
import type { ScrollDir } from "./drive-car-measure";

const NAMES = { car: "drive-car-live", side: "drive-side-live" };
const DEBOUNCE_MS = 120;

export class DriveCar extends HTMLElement {
  private root: HTMLElement | null = null;
  private lane: HTMLElement | null = null;
  private ownedStyle: HTMLStyleElement | null = null;
  private timer = 0;
  private lastY = 0;
  private scrollDir: ScrollDir = "down";
  private observers: { disconnect(): void }[] = [];
  private cleanups: (() => void)[] = [];

  connectedCallback(): void {
    if (typeof CSS === "undefined" || !CSS.supports("animation-timeline: scroll()")) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    this.root = this.closest<HTMLElement>(".drive-road");
    this.lane = this.querySelector<HTMLElement>("[data-drive-lane]");
    if (!this.root || !this.lane) return;

    this.measure();
    const again = (): void => this.schedule();
    window.addEventListener("resize", again);
    this.cleanups.push(() => window.removeEventListener("resize", again));
    void document.fonts?.ready.then(again);
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(again);
      ro.observe(this.lane);
      this.observers.push(ro);
    }

    this.lastY = window.scrollY;
    this.dataset.dir = this.scrollDir;
    const onScroll = (): void => {
      const y = window.scrollY;
      this.scrollDir = directionFromScroll(this.lastY, y, this.scrollDir);
      this.lastY = y;
      if (this.dataset.dir !== this.scrollDir) this.dataset.dir = this.scrollDir;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    this.cleanups.push(() => window.removeEventListener("scroll", onScroll));

    if (typeof IntersectionObserver !== "undefined") {
      const io = new IntersectionObserver((entries) => {
        for (const e of entries) this.toggleAttribute("data-offscreen", !e.isIntersecting);
      });
      io.observe(this.lane);
      this.observers.push(io);
    }
  }

  disconnectedCallback(): void {
    window.clearTimeout(this.timer);
    for (const o of this.observers) o.disconnect();
    for (const c of this.cleanups) c();
    this.observers = [];
    this.cleanups = [];
    this.ownedStyle?.remove();
    this.ownedStyle = null;
  }

  private schedule(): void {
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.measure(), DEBOUNCE_MS);
  }

  private measure(): void {
    const { root, lane } = this;
    if (!root || !lane) return;
    const band = bandForWidth(window.innerWidth);
    const lr = lane.getBoundingClientRect();
    const stops = [...root.querySelectorAll<HTMLElement>(".home-stops > div")].map((el) => {
      const r = el.getBoundingClientRect();
      return r.top + r.height / 2 - lr.top;
    });
    const closing = root.querySelector<HTMLElement>(".home-closing");
    if (!closing || lr.width === 0) return;
    let built;
    try {
      built = buildPath(
        band,
        anchorsFromMeasure(band, {
          width: lr.width,
          height: lr.height,
          left: lr.left,
          stopCenters: stops,
          closingTop: closing.getBoundingClientRect().top - lr.top,
        }),
      );
    } catch {
      return; // anchors out of order (e.g. a layout mid-change): keep the build-time road
    }
    const sx = lr.width / built.config.laneWidth;
    const css = keyframesToCss(scaleKeyframesX(built, sx), { unit: "px", names: NAMES });
    if (!this.ownedStyle) {
      this.ownedStyle = document.createElement("style");
      this.ownedStyle.setAttribute("data-drive-car-style", "");
      document.head.append(this.ownedStyle);
    }
    this.ownedStyle.textContent = css;

    root.style.setProperty("--dr-car-name", NAMES.car);
    root.style.setProperty("--dr-side-name", NAMES.side);
    for (const decl of pieceVars(built).split(";")) {
      const i = decl.indexOf(":");
      root.style.setProperty(decl.slice(0, i), decl.slice(i + 1));
    }
    // The road follows the same anchors: redraw the active band's road at the measured lane height.
    const svg = lane.querySelector<SVGSVGElement>(`.drive-road__road--${band}`);
    if (svg) {
      svg.setAttribute("viewBox", `0 0 ${built.config.laneWidth} ${laneHeight(built)}`);
      const d = built.d.replace(/(\d) (?=[-\d])/g, "$1,");
      svg.querySelectorAll("path").forEach((p) => p.setAttribute("d", d));
    }
    this.dataset.band = band;
  }
}

if (!customElements.get("drive-car")) customElements.define("drive-car", DriveCar);
