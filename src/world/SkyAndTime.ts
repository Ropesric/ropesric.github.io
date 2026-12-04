import { Color, DirectionalLight, FogExp2, HemisphereLight, Scene, Vector3 } from "three";
import { Sky } from "three/examples/jsm/objects/Sky.js";
import type { TimeOfDay } from "../core/Variations";

export interface SkyTimeSettings {
  elevation: number;
  azimuth: number;
  turbidity: number;
  rayleigh: number;
  mieCoefficient: number;
  mieDirectionalG: number;
  fog: string;
  fogDensity: number;
  hemisphereSky: string;
  hemisphereGround: string;
  sunColor: string;
  sunIntensity: number;
}

export const SKY_TIME_SETTINGS: Record<TimeOfDay, SkyTimeSettings> = {
  sunrise: {
    elevation: 8,
    azimuth: -118,
    turbidity: 7,
    rayleigh: 2.4,
    mieCoefficient: 0.008,
    mieDirectionalG: 0.82,
    fog: "#d3ae94",
    fogDensity: 0.0009,
    hemisphereSky: "#ffd7ad",
    hemisphereGround: "#71584a",
    sunColor: "#ffb56b",
    sunIntensity: 4.4,
  },
  morning: {
    elevation: 38,
    azimuth: -70,
    turbidity: 5,
    rayleigh: 1.8,
    mieCoefficient: 0.006,
    mieDirectionalG: 0.78,
    fog: "#b9ccd1",
    fogDensity: 0.00065,
    hemisphereSky: "#dff3ff",
    hemisphereGround: "#69776f",
    sunColor: "#fff1d2",
    sunIntensity: 5,
  },
  "golden-hour": {
    elevation: 18,
    azimuth: -52,
    turbidity: 8,
    rayleigh: 2.2,
    mieCoefficient: 0.009,
    mieDirectionalG: 0.84,
    fog: "#be9d7a",
    fogDensity: 0.00072,
    hemisphereSky: "#f5c58f",
    hemisphereGround: "#6f604f",
    sunColor: "#ffbd78",
    sunIntensity: 5.2,
  },
  sunset: {
    elevation: 7,
    azimuth: 58,
    turbidity: 9,
    rayleigh: 2.8,
    mieCoefficient: 0.01,
    mieDirectionalG: 0.86,
    fog: "#b98576",
    fogDensity: 0.0008,
    hemisphereSky: "#f1a7a0",
    hemisphereGround: "#54434a",
    sunColor: "#ff8e68",
    sunIntensity: 4,
  },
  "blue-hour": {
    elevation: -4,
    azimuth: -18,
    turbidity: 6,
    rayleigh: 3,
    mieCoefficient: 0.007,
    mieDirectionalG: 0.8,
    fog: "#667993",
    fogDensity: 0.001,
    hemisphereSky: "#718aa6",
    hemisphereGround: "#263746",
    sunColor: "#a9c8df",
    sunIntensity: 2.2,
  },
  "neon-night": {
    elevation: -14,
    azimuth: 38,
    turbidity: 4,
    rayleigh: 0.6,
    mieCoefficient: 0.012,
    mieDirectionalG: 0.88,
    fog: "#111a29",
    fogDensity: 0.00135,
    hemisphereSky: "#27364d",
    hemisphereGround: "#090d16",
    sunColor: "#778cff",
    sunIntensity: 1.8,
  },
};

export class SkyAndTime {
  readonly sky = new Sky();
  readonly hemisphere: HemisphereLight;
  readonly sun: DirectionalLight;
  private settings: SkyTimeSettings;

  constructor(
    private readonly scene: Scene,
    private timeOfDay: TimeOfDay = "golden-hour",
  ) {
    this.settings = SKY_TIME_SETTINGS[this.timeOfDay];
    this.sky.scale.setScalar(450000);
    this.hemisphere = new HemisphereLight(
      this.settings.hemisphereSky,
      this.settings.hemisphereGround,
      1,
    );
    this.sun = new DirectionalLight(this.settings.sunColor, this.settings.sunIntensity);
    this.sun.target.position.set(0, 0, 0);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
  }

  apply(): void {
    this.settings = SKY_TIME_SETTINGS[this.timeOfDay];
    const uniforms = this.sky.material.uniforms;
    uniforms.turbidity.value = this.settings.turbidity;
    uniforms.rayleigh.value = this.settings.rayleigh;
    uniforms.mieCoefficient.value = this.settings.mieCoefficient;
    uniforms.mieDirectionalG.value = this.settings.mieDirectionalG;

    const sunPosition = this.getSunPosition();
    uniforms.sunPosition.value.copy(sunPosition);
    this.sun.position.copy(sunPosition);
    this.sun.color.set(this.settings.sunColor);
    this.sun.intensity = this.settings.sunIntensity;
    this.hemisphere.color.set(this.settings.hemisphereSky);
    this.hemisphere.groundColor.set(this.settings.hemisphereGround);

    this.scene.add(this.sky, this.hemisphere, this.sun, this.sun.target);
    this.scene.background = new Color(this.settings.fog);
    this.scene.fog = new FogExp2(this.settings.fog, this.settings.fogDensity);
  }

  setTimeOfDay(timeOfDay: TimeOfDay): void {
    this.timeOfDay = timeOfDay;
    this.apply();
  }

  dispose(): void {
    this.scene.remove(this.sky, this.hemisphere, this.sun, this.sun.target);
  }

  private getSunPosition(): Vector3 {
    const elevation = (this.settings.elevation * Math.PI) / 180;
    const azimuth = (this.settings.azimuth * Math.PI) / 180;
    const radius = 1000;
    return new Vector3(
      Math.cos(elevation) * Math.sin(azimuth) * radius,
      Math.sin(elevation) * radius,
      Math.cos(elevation) * Math.cos(azimuth) * radius,
    );
  }
}
