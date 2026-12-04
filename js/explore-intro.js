import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import { gsap } from "gsap";

(() => {
  const canvas = document.querySelector("#explore-canvas");
  const cinematic = document.querySelector(".explore-cinematic");
  const fallback = document.querySelector("[data-explore-fallback]");
  const sceneLabel = document.querySelector("[data-explore-scene]");
  const sceneDuration = document.querySelector("[data-explore-duration]");
  const kicker = document.querySelector("[data-explore-kicker]");
  const title = document.querySelector("[data-explore-title]");
  const progress = document.querySelector("[data-explore-progress]");
  const stateLabel = document.querySelector("[data-explore-state]");
  const status = document.querySelector(".explore-status");
  const endCard = document.querySelector("[data-explore-end-card]");
  const pauseButton = document.querySelector("[data-explore-pause]");
  const soundButton = document.querySelector("[data-explore-sound]");
  const skipButton = document.querySelector("[data-explore-skip]");
  const replayButton = document.querySelector("[data-explore-replay]");
  const windowFrame = document.querySelector("[data-explore-window]");
  const chapterArrival = document.querySelector('[data-chapter="0"]');
  const chapterReveal = document.querySelector('[data-chapter="1"]');
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!canvas || !cinematic) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: window.devicePixelRatio < 2,
      alpha: false,
      powerPreference: "high-performance",
    });
  } catch (error) {
    fallback.hidden = false;
    cinematic.classList.add("is-fallback");
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = false;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05050a);
  scene.fog = new THREE.FogExp2(0x05050a, 0.0068);

  const camera = new THREE.PerspectiveCamera(
    reduceMotion ? 48 : 42,
    window.innerWidth / window.innerHeight,
    0.1,
    600,
  );

  const skyGeometry = new THREE.SphereGeometry(260, 32, 16);
  const skyMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x05061a) },
      horizonColor: { value: new THREE.Color(0x1a3448) },
      lowerColor: { value: new THREE.Color(0x05050a) },
      sunDirection: { value: new THREE.Vector3(-0.5, 0.18, 0.4).normalize() },
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform vec3 lowerColor;
      uniform vec3 sunDirection;
      varying vec3 vWorldPosition;
      void main() {
        vec3 direction = normalize(vWorldPosition);
        float height = clamp(direction.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 base = mix(horizonColor, topColor, smoothstep(0.42, 1.0, height));
        base = mix(lowerColor, base, smoothstep(0.0, 0.48, height));
        float sun = pow(max(dot(direction, sunDirection), 0.0), 160.0);
        gl_FragColor = vec4(base + vec3(1.0, 0.58, 0.32) * sun * 0.9, 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(skyGeometry, skyMaterial));

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.72,
    0.5,
    0.85,
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  const ambient = new THREE.HemisphereLight(0xddebdc, 0x5d5547, 2.1);
  scene.add(ambient);

  const sun = new THREE.DirectionalLight(0xffeed1, 3.2);
  sun.position.set(-90, 120, 60);
  scene.add(sun);

  const fill = new THREE.DirectionalLight(0x91b0c3, 1.2);
  fill.position.set(60, 20, -80);
  scene.add(fill);

  const materials = {
    warm: new THREE.MeshStandardMaterial({ color: 0xd9cfbd, roughness: 0.22, metalness: 0.58 }),
    stone: new THREE.MeshStandardMaterial({ color: 0x777a78, roughness: 0.18, metalness: 0.72 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x141625, roughness: 0.14, metalness: 0.82 }),
    glass: new THREE.MeshStandardMaterial({
      color: 0x667d82,
      roughness: 0.22,
      metalness: 0.28,
      emissive: 0x1d3538,
      emissiveIntensity: 0.38,
    }),
    coral: new THREE.MeshStandardMaterial({
      color: 0xff7657,
      roughness: 0.18,
      metalness: 0.68,
      emissive: 0xff007f,
      emissiveIntensity: 2.4,
      toneMapped: false,
    }),
    violet: new THREE.MeshStandardMaterial({
      color: 0x9b91cf,
      roughness: 0.16,
      metalness: 0.72,
      emissive: 0x7000ff,
      emissiveIntensity: 2.2,
      toneMapped: false,
    }),
  };

  const city = new THREE.Group();
  scene.add(city);

  function addBox(parent, width, height, depth, x, y, z, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  const water = new Reflector(new THREE.PlaneGeometry(700, 700), {
    clipBias: 0.003,
    textureWidth: Math.min(window.innerWidth * 0.75, 1024),
    textureHeight: Math.min(window.innerHeight * 0.75, 1024),
    color: 0x18303a,
  });
  water.rotation.x = -Math.PI / 2;
  water.position.y = -2.1;
  scene.add(water);

  const rainCount = reduceMotion ? 420 : 1100;
  const rainPositions = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i += 1) {
    rainPositions[i * 3] = (Math.random() - 0.5) * 240;
    rainPositions[i * 3 + 1] = Math.random() * 120 - 5;
    rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 240;
  }
  const rainGeometry = new THREE.BufferGeometry();
  rainGeometry.setAttribute("position", new THREE.BufferAttribute(rainPositions, 3));
  const rainMaterial = new THREE.PointsMaterial({
    color: 0x9fc7d1,
    size: 0.16,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const rain = new THREE.Points(rainGeometry, rainMaterial);
  scene.add(rain);

  for (let i = 0; i < 70; i += 1) {
    const height = 5 + Math.random() * (i % 11 === 0 ? 36 : 17);
    const width = 5 + Math.random() * 8;
    const depth = 5 + Math.random() * 8;
    const gridX = (i % 10) * 12 - 54;
    const gridZ = -Math.floor(i / 10) * 12 + 22;
    const hill = Math.max(0, (Math.abs(gridX) - 20) * 0.16);
    const material = i % 7 === 0
      ? materials.glass
      : i % 5 === 0
        ? materials.stone
        : materials.warm;
    const building = addBox(city, width, height + hill, depth, gridX, height / 2 - 1 + hill, gridZ, material);

    if (i % 3 === 0) {
      addBox(
        city,
        width * 0.76,
        0.18,
        0.12,
        gridX,
        height * 0.54 + hill,
        gridZ + depth / 2 + 0.08,
        i % 6 === 0 ? materials.coral : materials.violet,
      );
    }

    if (i % 6 === 0) {
      const strip = addBox(
        city,
        width * 0.72,
        0.18,
        depth * 0.72,
        gridX,
        height + hill + 0.2,
        gridZ,
        i % 12 === 0 ? materials.coral : materials.violet,
      );
      strip.position.y = height + hill + 0.2;
    }
  }

  const towerSpecs = [
    [-82, 22, -56, 18, 72, 18, "northstar"],
    [-58, 14, -78, 34, 48, 22, "asteron"],
    [82, 18, -48, 24, 62, 24, "cobalt"],
    [58, 15, -82, 36, 52, 26, "helix"],
    [22, 24, -115, 16, 86, 16, "relay"],
  ];

  towerSpecs.forEach(([x, y, z, width, height, depth, kind]) => {
    const group = new THREE.Group();
    const body = addBox(group, width, height, depth, 0, height / 2, 0, kind === "northstar" ? materials.glass : materials.warm);
    body.castShadow = false;

    const crown = addBox(
      group,
      width * 0.72,
      1.2,
      depth * 0.72,
      0,
      height + 0.8,
      0,
      kind === "relay" ? materials.coral : materials.violet,
    );
    crown.position.y = height + 0.8;

    group.position.set(x, y - 20, z);
    city.add(group);
  });

  const bridge = new THREE.Group();
  addBox(bridge, 170, 2.2, 13, 0, 5, -124, materials.dark);
  addBox(bridge, 146, 0.35, 9.2, 0, 6.4, -124, materials.warm);
  [-62, -31, 31, 62].forEach((x) => {
    addBox(bridge, 1.1, 30, 1.1, x, 17, -124, materials.violet);
  });
  scene.add(bridge);

  function makeHumanCharacter(x, z, accentMaterial) {
    const person = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.65, 2.4, 5, 10),
      new THREE.MeshStandardMaterial({
        color: 0x252d35,
        roughness: 0.32,
        metalness: 0.48,
      }),
    );
    body.position.y = 2.2;
    person.add(body);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.58, 16, 12),
      new THREE.MeshStandardMaterial({
        color: 0xbba99a,
        roughness: 0.48,
        metalness: 0.12,
      }),
    );
    head.position.y = 4.45;
    person.add(head);

    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(1.02, 0.18, 0.1),
      accentMaterial,
    );
    visor.position.set(0, 4.5, 0.52);
    person.add(visor);

    person.position.set(x, 0, z);
    city.add(person);
    return person;
  }

  makeHumanCharacter(-20, -18, materials.coral);
  makeHumanCharacter(14, -24, materials.violet);
  makeHumanCharacter(42, -34, materials.cyan || materials.glass);

  const relay = new THREE.Group();
  const relayBody = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.72, 1.6, 5, 12),
    new THREE.MeshStandardMaterial({
      color: 0xd9dfe0,
      roughness: 0.18,
      metalness: 0.82,
    }),
  );
  relayBody.position.y = 1.7;
  relay.add(relayBody);
  const relayEye = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 12, 8),
    materials.coral,
  );
  relayEye.position.set(0, 2.55, 0.68);
  relay.add(relayEye);
  relay.position.set(-8, 0, -14);
  city.add(relay);

  const signCanvas = document.createElement("canvas");
  signCanvas.width = 512;
  signCanvas.height = 128;
  const signContext = signCanvas.getContext("2d");
  signContext.fillStyle = "rgba(5,5,10,0)";
  signContext.fillRect(0, 0, 512, 128);
  signContext.strokeStyle = "#00f3ff";
  signContext.lineWidth = 4;
  signContext.strokeRect(8, 8, 496, 112);
  signContext.fillStyle = "#00f3ff";
  signContext.font = "700 52px monospace";
  signContext.textAlign = "center";
  signContext.fillText("ROPESRIC CITY", 256, 78);
  const signTexture = new THREE.CanvasTexture(signCanvas);
  const hologram = new THREE.Mesh(
    new THREE.PlaneGeometry(32, 8),
    new THREE.MeshBasicMaterial({
      map: signTexture,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
  );
  hologram.position.set(0, 28, -88);
  scene.add(hologram);

  const airport = new THREE.Group();
  const runway = addBox(airport, 190, 0.42, 19, 0, -0.2, 96, materials.dark);
  runway.position.z = 96;
  addBox(airport, 176, 0.08, 0.35, 0, 0.05, 96, new THREE.MeshBasicMaterial({ color: 0xf6f0d6 }));
  for (let x = -82; x <= 82; x += 14) {
    addBox(
      airport,
      7,
      0.12,
      0.55,
      x,
      0.08,
      96,
      new THREE.MeshBasicMaterial({ color: 0xf8f6e9 }),
    );
  }
  [-11, 11].forEach((z) => {
    for (let x = -92; x <= 92; x += 9) {
      const runwayLight = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 6, 6),
        new THREE.MeshBasicMaterial({ color: x % 18 === 0 ? 0x82d4a8 : 0xffb58e }),
      );
      runwayLight.position.set(x, 0.3, 96 + z);
      airport.add(runwayLight);
    }
  });
  addBox(airport, 42, 12, 18, -58, 5.8, 76, materials.glass);
  addBox(airport, 48, 5, 14, 35, 2.4, 72, materials.warm);
  addBox(airport, 68, 1.2, 7, 0, 13.2, 67, materials.coral);
  scene.add(airport);

  const routeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-74, 8, 12),
    new THREE.Vector3(-36, 7, 2),
    new THREE.Vector3(8, 7, -8),
    new THREE.Vector3(48, 7, -34),
  ]);
  const routeTube = new THREE.Mesh(
    new THREE.TubeGeometry(routeCurve, 80, 0.13, 6, false),
    materials.coral,
  );
  scene.add(routeTube);

  const droneGroup = new THREE.Group();
  for (let i = 0; i < 8; i += 1) {
    const drone = new THREE.Group();
    addBox(drone, 2.8, 0.38, 1.4, 0, 0, 0, materials.dark);
    const light = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 8),
      new THREE.MeshBasicMaterial({ color: i % 2 ? 0xff7657 : 0x9b91cf }),
    );
    light.position.set(1.1, 0.18, 0);
    drone.add(light);
    drone.position.set(-95 + i * 24, 24 + (i % 3) * 5, -25 - i * 8);
    droneGroup.add(drone);
  }
  scene.add(droneGroup);

  const cloudGroup = new THREE.Group();
  const cloudMaterial = new THREE.MeshBasicMaterial({
    color: 0xf1f3ec,
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
  });
  for (let i = 0; i < 24; i += 1) {
    const cloud = new THREE.Group();
    const pieces = 3 + (i % 3);
    for (let j = 0; j < pieces; j += 1) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(4 + (j % 2) * 2.2, 10, 8),
        cloudMaterial,
      );
      puff.position.set(j * 4.4 - pieces * 1.8, Math.sin(j * 1.7) * 1.8, j % 2 * 1.8);
      puff.scale.y = 0.58;
      cloud.add(puff);
    }
    cloud.position.set(
      -92 + (i % 8) * 28,
      22 + (i % 4) * 6,
      42 - Math.floor(i / 8) * 34,
    );
    cloud.scale.setScalar(0.7 + (i % 5) * 0.18);
    cloudGroup.add(cloud);
  }
  cloudGroup.children.forEach((cloud) => {
    cloud.traverse((child) => {
      if (child.isMesh) child.visible = reduceMotion;
    });
  });

  const cloudCanvas = document.createElement("canvas");
  cloudCanvas.width = 128;
  cloudCanvas.height = 128;
  const cloudContext = cloudCanvas.getContext("2d");
  const cloudGradient = cloudContext.createRadialGradient(64, 64, 8, 64, 64, 64);
  cloudGradient.addColorStop(0, "rgba(255,255,255,0.92)");
  cloudGradient.addColorStop(0.45, "rgba(225,232,232,0.82)");
  cloudGradient.addColorStop(0.72, "rgba(160,178,184,0.34)");
  cloudGradient.addColorStop(1, "rgba(90,110,120,0)");
  cloudContext.fillStyle = cloudGradient;
  cloudContext.fillRect(0, 0, 128, 128);
  const cloudTexture = new THREE.CanvasTexture(cloudCanvas);
  const cloudSpriteMaterial = new THREE.SpriteMaterial({
    map: cloudTexture,
    transparent: true,
    depthWrite: false,
    opacity: 0.78,
  });
  for (let i = 0; i < 58; i += 1) {
    const sprite = new THREE.Sprite(cloudSpriteMaterial.clone());
    sprite.position.set(
      -125 + (i % 12) * 23,
      19 + (i % 7) * 4.2,
      -90 + Math.floor(i / 12) * 34,
    );
    const scale = 20 + (i % 6) * 5;
    sprite.scale.set(scale * 1.7, scale, 1);
    sprite.userData.speed = 0.008 + (i % 5) * 0.002;
    cloudGroup.add(sprite);
  }
  scene.add(cloudGroup);

  const arrivalVehicle = new THREE.Group();
  const fuselage = new THREE.Mesh(
    new THREE.CylinderGeometry(3.1, 3.8, 20, 32),
    new THREE.MeshStandardMaterial({ color: 0xe8e6df, roughness: 0.38, metalness: 0.16 }),
  );
  fuselage.rotation.z = Math.PI / 2;
  arrivalVehicle.add(fuselage);

  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(3.1, 5.2, 32),
    new THREE.MeshStandardMaterial({ color: 0xf1efe8, roughness: 0.32, metalness: 0.14 }),
  );
  nose.rotation.z = -Math.PI / 2;
  nose.position.x = 12.2;
  arrivalVehicle.add(nose);

  const tailCone = new THREE.Mesh(
    new THREE.ConeGeometry(3.2, 5.8, 32),
    new THREE.MeshStandardMaterial({ color: 0xd7d6cf, roughness: 0.42, metalness: 0.12 }),
  );
  tailCone.rotation.z = Math.PI / 2;
  tailCone.position.x = -12.5;
  arrivalVehicle.add(tailCone);

  const wingMaterial = new THREE.MeshStandardMaterial({
    color: 0xd7d7d1,
    roughness: 0.42,
    metalness: 0.18,
  });
  addBox(arrivalVehicle, 13.5, 0.32, 5.8, -1.8, -0.2, 0, wingMaterial);
  addBox(arrivalVehicle, 6.8, 0.28, 3.2, -7.5, 1.8, 0, wingMaterial);
  addBox(arrivalVehicle, 0.45, 7.2, 3.6, -9.2, 4.7, 0, materials.coral);

  [-6.2, 6.2].forEach((z) => {
    const engine = new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 1.55, 3.8, 20),
      new THREE.MeshStandardMaterial({ color: 0xbfc4c1, roughness: 0.28, metalness: 0.44 }),
    );
    engine.rotation.z = Math.PI / 2;
    engine.position.set(-2.4, -2.2, z);
    arrivalVehicle.add(engine);

    for (let i = -5; i <= 5; i += 2) {
      const window = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 0.42, 0.08),
        new THREE.MeshBasicMaterial({ color: 0x1a292d }),
      );
      window.position.set(i, 1.15, z > 0 ? 3.08 : -3.08);
      arrivalVehicle.add(window);
    }
  });

  const fuselageMark = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.12, 0.12),
    materials.coral,
  );
  fuselageMark.position.set(1.2, 2.8, 3.22);
  arrivalVehicle.add(fuselageMark);

  [-6.2, 6.2].forEach((z) => {
    const contrail = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 0.65),
      new THREE.MeshBasicMaterial({
        color: 0xeafcff,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    contrail.position.set(-41, -2.2, z);
    contrail.rotation.y = Math.PI / 2;
    contrail.rotation.z = z > 0 ? -0.035 : 0.035;
    arrivalVehicle.add(contrail);
  });
  scene.add(arrivalVehicle);

  const introScene = { number: 0, elapsed: 0, duration: reduceMotion ? 2.2 : 8.2 };
  let paused = false;
  let soundEnabled = false;
  let audioContext;
  let audioGain;
  let rafId;

  const cameraPosition = new THREE.Vector3();
  const cameraTarget = new THREE.Vector3();

  function smoothstep(value) {
    const t = THREE.MathUtils.clamp(value, 0, 1);
    return t * t * (3 - 2 * t);
  }

  function setLoadingState(amount) {
    const percent = THREE.MathUtils.clamp(amount, 0, 1);
    progress.style.width = `${percent * 100}%`;

    if (percent < 0.25) {
      kicker.textContent = "NEXT STOP";
      stateLabel.textContent = "Aircraft / clouds";
    } else if (percent < 0.5) {
      kicker.textContent = "NEXT STOP";
      stateLabel.textContent = "Cloud break / bay";
    } else if (percent < 0.75) {
      kicker.textContent = "NEXT STOP";
      stateLabel.textContent = "Bridge / approach road";
    } else if (percent < 0.96) {
      kicker.textContent = "NEXT STOP";
      stateLabel.textContent = "Café / first district";
    } else {
      kicker.textContent = "ENTERING ROPESRIC CITY";
      stateLabel.textContent = "Clouds clearing";
    }
  }

  function setScene(number) {
    introScene.number = number;
    introScene.elapsed = 0;
    introScene.duration = number === 0
      ? (reduceMotion ? 2.2 : 8.2)
      : (reduceMotion ? 3 : 18);
    status.classList.toggle("is-hidden", number === 1);
    endCard.hidden = true;
    gsap.fromTo(
      status,
      { opacity: 0, y: 12 },
      { opacity: 1, y: 0, duration: 0.8, ease: "power3.out", overwrite: true },
    );

    if (number === 0) {
      sceneLabel.textContent = "00";
      sceneDuration.textContent = "LOADING FLIGHT";
      kicker.textContent = "NEXT STOP";
      title.textContent = "Ropesric City";
      city.visible = false;
      bridge.visible = false;
      routeTube.visible = false;
      airport.visible = false;
      windowFrame.classList.add("is-hidden");
      windowFrame.hidden = true;
      chapterArrival.classList.add("is-active");
      chapterReveal.classList.remove("is-active");
      setLoadingState(0);
      skipButton.innerHTML = 'Skip to city reveal <span aria-hidden="true">→</span>';
    } else {
      sceneLabel.textContent = "01";
      sceneDuration.textContent = "CITY REVEAL";
      city.visible = true;
      bridge.visible = true;
      routeTube.visible = true;
      airport.visible = true;
      windowFrame.classList.add("is-hidden");
      windowFrame.hidden = true;
      chapterArrival.classList.remove("is-active");
      chapterReveal.classList.add("is-active");
      skipButton.innerHTML = 'Finish intro <span aria-hidden="true">→</span>';
    }
  }

  function finishIntro() {
    status.classList.add("is-hidden");
    endCard.hidden = false;
  }

  function updateScene(delta, now) {
    if (paused) return;

    introScene.elapsed += delta;
    const rawProgress = introScene.elapsed / introScene.duration;
    const amount = smoothstep(rawProgress);

    if (introScene.number === 0) {
      const loadingProgress = THREE.MathUtils.clamp(rawProgress * 1.05, 0, 1);
      setLoadingState(loadingProgress);

      arrivalVehicle.visible = true;
      arrivalVehicle.scale.setScalar(1.15);
      arrivalVehicle.position.set(
        -18 + amount * 36,
        38,
        10,
      );
      arrivalVehicle.rotation.y = -0.16 + amount * 0.32;
      arrivalVehicle.rotation.z = Math.sin(amount * Math.PI) * 0.018;
      cameraPosition.set(
        arrivalVehicle.position.x + 24,
        arrivalVehicle.position.y + 10,
        arrivalVehicle.position.z + 44,
      );
      cameraTarget.copy(arrivalVehicle.position);
      cloudGroup.visible = true;
      cloudGroup.children.forEach((cloud, index) => {
        cloud.position.z -= 0.035 + index * 0.002;
        cloud.position.x += Math.sin(performance.now() * 0.00008 + index) * 0.002;
        if (cloud.position.z < -68) cloud.position.z = 48;
      });
    } else {
      cloudGroup.visible = amount > 0.08;
      if (amount > 0.08) {
        cloudGroup.children.forEach((cloud) => {
          cloud.position.y += 0.025;
        });
      }
      if (amount < 0.52) {
        arrivalVehicle.visible = true;
        arrivalVehicle.scale.setScalar(0.7);
        arrivalVehicle.position.set(
          -110 + amount * 260,
          34,
          10,
        );
        arrivalVehicle.rotation.y = -0.16;
        arrivalVehicle.rotation.z = 0;

        const flyKeys = [
          new THREE.Vector3(16, 18, 44),
          new THREE.Vector3(-52, 38, 24),
          new THREE.Vector3(-32, 28, -42),
          new THREE.Vector3(28, 18, -62),
        ];
        const targetKeys = [
          new THREE.Vector3(0, 8, -28),
          new THREE.Vector3(-18, 10, -48),
          new THREE.Vector3(12, 8, -78),
          new THREE.Vector3(34, 8, -42),
        ];

        const keyCount = flyKeys.length - 1;
        const scaled = amount / 0.52 * keyCount;
        const index = Math.min(Math.floor(scaled), keyCount - 1);
        const local = smoothstep(scaled - index);
        cameraPosition.copy(flyKeys[index].lerp(flyKeys[index + 1], local));
        cameraTarget.copy(targetKeys[index].lerp(targetKeys[index + 1], local));
      } else {
        const landingAmount = smoothstep((amount - 0.52) / 0.48);
        arrivalVehicle.visible = true;
        arrivalVehicle.scale.setScalar(0.95);
        arrivalVehicle.position.set(
          -82 + landingAmount * 164,
          28 - landingAmount * 26.8,
          96,
        );
        arrivalVehicle.rotation.y = 0;
        arrivalVehicle.rotation.z = Math.sin(landingAmount * Math.PI) * 0.012;
        cameraPosition.set(
          arrivalVehicle.position.x - 30,
          arrivalVehicle.position.y + 12,
          arrivalVehicle.position.z + 38,
        );
        cameraTarget.copy(arrivalVehicle.position);
      }

      if (amount > 0.52) {
        kicker.textContent = "ROPESRIC INTERNATIONAL / FINAL APPROACH";
      } else if (amount < 0.2) {
        kicker.textContent = "ROPESRIC CITY";
      } else if (amount < 0.43) {
        kicker.textContent = "BAYLIGHT TOWER DISTRICT";
      } else if (amount < 0.68) {
        kicker.textContent = "FOUNDRY PIER";
      } else if (amount < 0.88) {
        kicker.textContent = "RELAY HILL";
      } else {
        kicker.textContent = "STUDIO DISTRICT";
      }
    }

    camera.position.copy(cameraPosition);
    camera.lookAt(cameraTarget);

    droneGroup.children.forEach((drone, index) => {
      drone.position.x += (0.018 + index * 0.001);
      drone.position.z -= 0.012;
      if (drone.position.x > 112) drone.position.x = -112;
      drone.rotation.y = Math.sin(performance.now() * 0.0004 + index) * 0.08;
    });

    relay.position.x = -8 + Math.sin(now * 0.00035) * 1.2;
    relay.rotation.y = Math.sin(now * 0.00028) * 0.22;
    hologram.material.opacity =
      0.56 + Math.sin(now * 0.0018) * 0.14;

    water.position.z = (water.position.z + 0.004) % 10;

    if (!reduceMotion) {
      const positions = rain.geometry.attributes.position.array;
      for (let i = 1; i < positions.length; i += 3) {
        positions[i] -= 0.38;
        if (positions[i] < -5) positions[i] = 115;
      }
      rain.geometry.attributes.position.needsUpdate = true;
    }

    if (rawProgress >= 1) {
      if (introScene.number === 0) setScene(1);
      else finishIntro();
    }
  }

  let previousTime = performance.now();

  function animate(now) {
    const delta = Math.min((now - previousTime) / 1000, 0.05);
    previousTime = now;
    updateScene(delta, now);
    composer.render();
    rafId = requestAnimationFrame(animate);
  }

  function resize() {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    composer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }

  function startAudio() {
    if (audioContext) return;
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    audioGain = audioContext.createGain();
    audioGain.gain.value = 0.0001;
    audioGain.connect(audioContext.destination);

    const carrier = audioContext.createOscillator();
    carrier.type = "sine";
    carrier.frequency.value = 82;

    const overtone = audioContext.createOscillator();
    overtone.type = "triangle";
    overtone.frequency.value = 164;
    const overtoneGain = audioContext.createGain();
    overtoneGain.gain.value = 0.06;

    carrier.connect(audioGain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(audioGain);
    carrier.start();
    overtone.start();
    audioGain.gain.exponentialRampToValueAtTime(0.035, audioContext.currentTime + 1.2);
  }

  function stopAudio() {
    if (!audioContext || !audioGain) return;
    audioGain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + 0.3);
  }

  pauseButton.addEventListener("click", () => {
    paused = !paused;
    pauseButton.setAttribute("aria-pressed", String(paused));
    pauseButton.setAttribute("aria-label", paused ? "Resume cinematic" : "Pause cinematic");
    pauseButton.querySelector("[data-pause-icon]").textContent = paused ? "▶" : "Ⅱ";
  });

  soundButton.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    soundButton.setAttribute("aria-pressed", String(soundEnabled));
    soundButton.setAttribute("aria-label", soundEnabled ? "Turn sound off" : "Turn sound on");
    if (soundEnabled) startAudio();
    else stopAudio();
  });

  skipButton.addEventListener("click", () => {
    if (introScene.number === 0) setScene(1);
    else finishIntro();
  });

  replayButton.addEventListener("click", () => {
    setScene(0);
  });

  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", () => {
    paused = document.hidden;
  });

  setScene(0);
  requestAnimationFrame(() => canvas.classList.add("is-ready"));
  rafId = requestAnimationFrame(animate);
})();
