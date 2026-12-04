import {
  BufferGeometry,
  MeshStandardMaterial,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  TangentSpaceNormalMap,
  TextureLoader,
  Vector2,
  type WebGLRenderer,
} from "three";

export type PbrMaterialOptions = {
  metalness?: number;
  roughness?: number;
  repeat?: number | readonly [number, number];
  normalScale?: number | readonly [number, number];
  aoMapIntensity?: number;
  textureLoader?: TextureLoader;
};

const MAP_FILES = {
  albedo: "albedo.jpg",
  normal: "normal.jpg",
  roughness: "roughness.jpg",
  ao: "ao.jpg",
} as const;

const MATERIAL_NAME_PATTERN = /^[a-z0-9][a-z0-9_-]*$/i;

/**
 * Loads albedo, OpenGL tangent-space normal, roughness, and AO maps from the
 * public textures directory and configures them for repeated PBR use.
 */
export async function loadPbrMaterial(
  materialName: string,
  renderer: WebGLRenderer,
  options: PbrMaterialOptions = {},
): Promise<MeshStandardMaterial> {
  if (!MATERIAL_NAME_PATTERN.test(materialName)) {
    throw new Error(`Invalid PBR material name: "${materialName}"`);
  }

  const loader = options.textureLoader ?? new TextureLoader();
  const directory = new URL(`./textures/${materialName}/`, document.baseURI);
  const [albedoMap, normalMap, roughnessMap, aoMap] = await Promise.all([
    loader.loadAsync(new URL(MAP_FILES.albedo, directory).href),
    loader.loadAsync(new URL(MAP_FILES.normal, directory).href),
    loader.loadAsync(new URL(MAP_FILES.roughness, directory).href),
    loader.loadAsync(new URL(MAP_FILES.ao, directory).href),
  ]);
  const maps = [albedoMap, normalMap, roughnessMap, aoMap];
  const repeat = typeof options.repeat === "number"
    ? [options.repeat, options.repeat]
    : options.repeat ?? [1, 1];
  const anisotropy = renderer.capabilities.getMaxAnisotropy();

  albedoMap.colorSpace = SRGBColorSpace;
  normalMap.colorSpace = NoColorSpace;
  roughnessMap.colorSpace = NoColorSpace;
  aoMap.colorSpace = NoColorSpace;
  normalMap.channel = 0;
  roughnessMap.channel = 0;
  aoMap.channel = 1;

  maps.forEach((texture) => {
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
    texture.anisotropy = anisotropy;
    texture.repeat.set(repeat[0], repeat[1]);
  });

  const material = new MeshStandardMaterial({
    map: albedoMap,
    normalMap,
    roughnessMap,
    aoMap,
    metalness: options.metalness ?? 0,
    roughness: options.roughness ?? 1,
    aoMapIntensity: options.aoMapIntensity ?? 1,
    normalMapType: TangentSpaceNormalMap,
  });

  const normalScale = options.normalScale;
  if (typeof normalScale === "number") {
    material.normalScale.set(normalScale, normalScale);
  } else if (normalScale) {
    material.normalScale.copy(new Vector2(normalScale[0], normalScale[1]));
  }

  return material;
}

export function ensureAOUVs(geometry: BufferGeometry): BufferGeometry {
  const uv = geometry.getAttribute("uv");
  if (!uv) {
    throw new Error("AO-mapped geometry must include a uv attribute.");
  }

  geometry.setAttribute("uv1", uv.clone());
  return geometry;
}
