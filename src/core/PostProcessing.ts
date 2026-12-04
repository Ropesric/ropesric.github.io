import {
  BloomEffect,
  EffectComposer,
  EffectPass,
  NormalPass,
  RenderPass,
  SMAAEffect,
  SMAAPreset,
  SSAOEffect,
  ToneMappingEffect,
  ToneMappingMode,
} from "postprocessing";
import { HalfFloatType, Scene, WebGLRenderer, type PerspectiveCamera } from "three";

export function createPostProcessing(
  renderer: WebGLRenderer,
  scene: Scene,
  camera: PerspectiveCamera,
  reducedMotion: boolean,
): EffectComposer {
  const composer = new EffectComposer(renderer, {
    frameBufferType: HalfFloatType,
  });
  composer.addPass(new RenderPass(scene, camera));
  const normalPass = new NormalPass(scene, camera, { resolutionScale: 0.5 });
  composer.addPass(normalPass);

  const ambientOcclusion = new SSAOEffect(camera, normalPass.texture, {
    samples: reducedMotion ? 5 : 8,
    rings: 5,
    radius: 0.12,
    intensity: 1.25,
    resolutionScale: 0.5,
  });
  const bloom = new BloomEffect({
    intensity: 0.42,
    luminanceThreshold: 0.82,
    luminanceSmoothing: 0.16,
    mipmapBlur: true,
  });
  const toneMapping = new ToneMappingEffect({
    mode: ToneMappingMode.ACES_FILMIC,
  });
  const antialias = new SMAAEffect({
    preset: SMAAPreset.MEDIUM,
  });

  composer.addPass(new EffectPass(camera, ambientOcclusion, bloom, toneMapping, antialias));
  return composer;
}
