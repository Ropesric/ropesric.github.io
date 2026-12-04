import { PMREMGenerator, Scene, WebGLRenderer, type Texture } from "three";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { SkyAndTime } from "../world/SkyAndTime";
import type { TimeOfDay } from "./Variations";

export type EnvironmentLighting = {
  dispose(): void;
};

export async function createEnvironment(
  scene: Scene,
  renderer: WebGLRenderer,
  timeOfDay: TimeOfDay = "golden-hour",
): Promise<EnvironmentLighting> {
  const hdr = await new RGBELoader().loadAsync(
    new URL("./hdr/spruit_sunrise_1k.hdr", document.baseURI).href,
  );
  const pmrem = new PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const environment: Texture = pmrem.fromEquirectangular(hdr).texture;
  scene.environment = environment;
  scene.environmentIntensity = 0.7;
  const skyAndTime = new SkyAndTime(scene, timeOfDay);
  skyAndTime.apply();

  pmrem.dispose();

  return {
    dispose() {
      environment.dispose();
      hdr.dispose();
      scene.environment = null;
      skyAndTime.dispose();
    },
  };
}
