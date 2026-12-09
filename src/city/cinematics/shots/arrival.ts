import type { CameraRailShot } from "../CameraRail";

export const arrivalShots: Record<"bridge-first" | "skyline-first", CameraRailShot> = {
  "bridge-first": {
    duration: 8,
    easing: "power1.inOut",
    cameraPoints: [
      [-120, 150, 360],
      [-40, 140, 320],
      [80, 112, 210],
      [160, 96, 80],
      [120, 72, -40],
    ],
    lookPoints: [
      [-40, 30, 20],
      [0, 38, -20],
      [60, 34, -80],
      [20, 28, 100],
      [-40, 24, 174],
    ],
  },
  "skyline-first": {
    duration: 8,
    easing: "power1.inOut",
    cameraPoints: [
      [-180, 170, 300],
      [-100, 155, 220],
      [20, 126, 120],
      [120, 100, 40],
      [180, 78, -80],
    ],
    lookPoints: [
      [-20, 36, 40],
      [40, 42, -30],
      [80, 34, -100],
      [20, 30, 20],
      [-60, 26, 174],
    ],
  },
};
