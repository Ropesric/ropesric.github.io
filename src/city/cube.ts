// T00 Scaffold — spinning cube smoke test.
// Verifies the Vite + TypeScript (strict) + three.js pipeline end to end.
// AC: `npm run dev` shows a spinning cube.

import { AmbientLight, BoxGeometry, DirectionalLight, Mesh, MeshStandardMaterial } from "three";
import { Engine } from "./core/Engine";

const canvas = document.querySelector<HTMLCanvasElement>("#cube-canvas");
const fallback = document.querySelector<HTMLElement>("[data-cube-fallback]");

if (canvas && fallback) {
  void start().catch((error: unknown) => {
    console.error("[T00] spinning cube failed to initialize.", error);
    fallback.hidden = false;
    fallback.textContent = "The 3D cube could not load. WebGL may be unavailable in this browser.";
  });
}

async function start(): Promise<void> {
  if (!canvas || !fallback) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const engine = new Engine(canvas, reduceMotion);
  engine.scene.background = null;

  const geometry = new BoxGeometry(1.2, 1.2, 1.2);
  const material = new MeshStandardMaterial({
    color: 0x4f8cff,
    roughness: 0.35,
    metalness: 0.1,
  });
  const cube = new Mesh(geometry, material);
  engine.scene.add(cube);

  const ambient = new AmbientLight(0xffffff, 0.6);
  const key = new DirectionalLight(0xffffff, 2.2);
  key.position.set(3, 4, 5);
  engine.scene.add(ambient, key);

  engine.camera.position.set(0, 0, 4.2);
  engine.camera.lookAt(0, 0, 0);

  window.addEventListener(
    "pagehide",
    () => {
      geometry.dispose();
      material.dispose();
      engine.dispose();
    },
    { once: true },
  );

  engine.start((delta) => {
    if (!reduceMotion) {
      cube.rotation.x += delta * 0.6;
      cube.rotation.y += delta * 0.9;
    }
  });
}
