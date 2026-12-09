import { MathUtils, Vector3 } from "three";
import { Engine } from "./core/Engine";
import { createEnvironment, type EnvironmentLighting } from "./core/Environment";
import { createPostProcessing } from "./core/PostProcessing";
import { ArrivalAircraft } from "./world/ArrivalAircraft";
import { CabinInterior } from "./world/CabinInterior";
import { CityBuilder } from "./world/CityBuilder";
import { CinematicCameraController, type CameraShot } from "./core/CinematicCameraController";

type SceneNumber = 0 | 1;

const canvas = document.querySelector<HTMLCanvasElement>("#explore-canvas");
const cinematic = document.querySelector<HTMLElement>(".explore-cinematic");
const fallback = document.querySelector<HTMLElement>("[data-explore-fallback]");
const sceneLabel = document.querySelector<HTMLElement>("[data-explore-scene]");
const sceneDuration = document.querySelector<HTMLElement>("[data-explore-duration]");
const kicker = document.querySelector<HTMLElement>("[data-explore-kicker]");
const title = document.querySelector<HTMLElement>("[data-explore-title]");
const progress = document.querySelector<HTMLElement>("[data-explore-progress]");
const stateLabel = document.querySelector<HTMLElement>("[data-explore-state]");
const startScreen = document.querySelector<HTMLElement>("[data-explore-start-screen]");
const startKicker = document.querySelector<HTMLElement>("[data-explore-start-kicker]");
const startTitle = document.querySelector<HTMLElement>("[data-explore-start-title]");
const startProgress = document.querySelector<HTMLElement>("[data-explore-start-progress]");
const startState = document.querySelector<HTMLElement>("[data-explore-start-state]");
const startButton = document.querySelector<HTMLButtonElement>("[data-explore-start]");
const status = document.querySelector<HTMLElement>(".explore-status");
const endCard = document.querySelector<HTMLElement>("[data-explore-end-card]");
const pauseButton = document.querySelector<HTMLButtonElement>("[data-explore-pause]");
const soundButton = document.querySelector<HTMLButtonElement>("[data-explore-sound]");
const skipButton = document.querySelector<HTMLButtonElement>("[data-explore-skip]");
const replayButton = document.querySelector<HTMLButtonElement>("[data-explore-replay]");
const chapterArrival = document.querySelector<HTMLElement>('[data-chapter="0"]');
const chapterReveal = document.querySelector<HTMLElement>('[data-chapter="1"]');
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (
  canvas && cinematic && fallback && sceneLabel && sceneDuration && kicker && title
  && progress && stateLabel && startScreen && startKicker && startTitle && startProgress
  && startState && startButton && status && endCard && pauseButton && soundButton
  && skipButton && replayButton && chapterArrival && chapterReveal
) {
  void initializeIntro().catch((error: unknown) => {
    console.error("Ropesric City intro failed to initialize.", error);
    fallback.hidden = false;
    const message = fallback.querySelector("p:last-of-type");
    if (message) {
      message.textContent =
        "The 3D introduction could not load its local assets. The regular Ropesric site is still available.";
    }
    cinematic.classList.add("is-fallback");
  });
}

async function initializeIntro(): Promise<void> {
  if (!canvas || !cinematic || !fallback) return;

  const engine = new Engine(canvas, reduceMotion);
  let environment: EnvironmentLighting | undefined;
  let composer: ReturnType<typeof createPostProcessing> | undefined;
  let city: CityBuilder | undefined;
  let aircraft: ArrivalAircraft | undefined;
  let cabin: CabinInterior | undefined;
  let cameraController: CinematicCameraController | undefined;
  let paused = false;
  let started = false;
  let soundEnabled = false;
  let audioContext: AudioContext | undefined;
  let audioGain: GainNode | undefined;
  let currentScene: SceneNumber = 0;
  let elapsed = 0;
  const lookTarget = new Vector3();
  const desiredCamera = new Vector3();
  const planePosition = new Vector3();
  let manualCamera = false;

  try {
    setStartState("Preparing the golden-hour sky", 0.05);
    environment = await createEnvironment(engine.scene, engine.renderer);
    composer = createPostProcessing(engine.renderer, engine.scene, engine.camera, reduceMotion);
    engine.setComposer(composer);

    setStartState("Building the procedural city", 0.3);
    city = new CityBuilder(engine.renderer);
    await city.build();
    engine.scene.add(city.group);

    setStartState("Loading the procedural aircraft", 0.62);
    aircraft = new ArrivalAircraft();
    engine.scene.add(aircraft.group);

    setStartState("Building the passenger cabin", 0.82);
    cabin = new CabinInterior(new Vector3(-272, 94, 100), 0);
    await cabin.build(engine.renderer);
    engine.scene.add(cabin.group);

    cameraController = new CinematicCameraController(engine.camera, canvas, {
      onManualControl: () => {
        manualCamera = true;
      },
      onShotChange: (shot: CameraShot, info: { label: string; kicker: string; title: string }) => {
        if (kicker) kicker.textContent = info.kicker;
        if (title) title.textContent = info.title;
        if (stateLabel) stateLabel.textContent = `Camera / ${info.label}`;
      },
    });

    setStartState("World and camera controls ready", 1);
    enableStartButton();
  } catch (error) {
    cameraController?.dispose();
    city?.dispose();
    cabin?.dispose();
    aircraft?.dispose();
    environment?.dispose();
    engine.dispose();
    throw error;
  }

  function setStartState(message: string, amount: number): void {
    if (startState) startState.textContent = message;
    if (startProgress) startProgress.style.width = `${MathUtils.clamp(amount, 0, 1) * 100}%`;
    if (stateLabel) stateLabel.textContent = message;
    if (progress) progress.style.width = `${MathUtils.clamp(amount, 0, 1) * 100}%`;
  }

  function enableStartButton(): void {
    if (!startButton || !startScreen) return;
    startButton.disabled = false;
    startButton.removeAttribute("aria-disabled");
    startScreen.classList.add("is-ready");
    if (startTitle) startTitle.textContent = "Ready to explore.";
    if (startKicker) startKicker.textContent = "PROCEDURAL 3D CITY / READY";
    if (startState) startState.textContent = "Press START, then use camera controls to navigate";
    if (reduceMotion) startButton.focus();
  }

  function beginCinematic(): void {
    if (started || !startScreen || !startButton || !canvas) return;
    started = true;
    startScreen.classList.add("is-hidden");
    startButton.disabled = true;
    canvas.classList.add("is-ready");
    window.setTimeout(() => startScreen.remove(), 1200);
    setScene(0);
    engine.start((delta, _elapsed, now) => {
      updateScene(delta, now);
    });
  }

  function setScene(sceneNumber: SceneNumber): void {
    currentScene = sceneNumber;
    elapsed = 0;
    manualCamera = false;
    if (endCard) endCard.hidden = true;
    status?.classList.toggle("is-hidden", sceneNumber === 1 && !reduceMotion);

    if (sceneNumber === 0) {
      if (sceneLabel) sceneLabel.textContent = "00";
      if (sceneDuration) sceneDuration.textContent = "CINEMATIC ARRIVAL";
      if (kicker) kicker.textContent = "ROPESRIC CITY / ARRIVAL";
      if (title) title.textContent = "An aircraft approaches.";
      if (chapterArrival) chapterArrival.classList.add("is-active");
      if (chapterReveal) chapterReveal.classList.remove("is-active");
      if (skipButton) skipButton.innerHTML = 'Skip to city navigation <span aria-hidden="true">→</span>';
      if (cabin) cabin.group.visible = false;
      if (aircraft) {
        aircraft.group.visible = true;
        aircraft.group.scale.setScalar(0.25);
        aircraft.group.position.set(0, 120, -300);
        aircraft.group.rotation.set(0, Math.PI, 0);
      }
      engine.camera.position.set(0, 18, 200);
      engine.camera.lookAt(0, 70, 120);
      return;
    }

    if (sceneLabel) sceneLabel.textContent = "01";
    if (sceneDuration) sceneDuration.textContent = "CAMERA NAVIGATION";
    if (aircraft) aircraft.group.visible = true;
    if (cabin) cabin.group.visible = false;
    if (chapterArrival) chapterArrival.classList.remove("is-active");
    if (chapterReveal) chapterReveal.classList.add("is-active");
    if (skipButton) skipButton.innerHTML = 'Finish intro <span aria-hidden="true">→</span>';
    if (kicker) kicker.textContent = "CINEMATIC CAMERA / CITY NAVIGATION";
    if (title) title.textContent = "Navigate the generated city.";
    if (stateLabel) stateLabel.textContent = "WASD / drag / wheel · 1–5 for shots · C for cinematic";
    if (reduceMotion) {
      if (aircraft) aircraft.setPose(city?.runwayPosition ?? new Vector3(0, 6.7, 174), Math.PI, 0, 0, true);
      finishIntro();
    } else {
      status?.classList.add("is-hidden");
    }
    cameraController?.goToShot("skyline");
  }

  function finishIntro(): void {
    status?.classList.add("is-hidden");
    if (endCard) endCard.hidden = false;
  }

  function updateProgress(amount: number, message: string): void {
    if (progress) progress.style.width = `${MathUtils.clamp(amount, 0, 1) * 100}%`;
    if (stateLabel) stateLabel.textContent = message;
  }

  function updateScene(delta: number, now: number): void {
    if (!aircraft || !city || !cameraController) return;
    if (paused || reduceMotion) return;
    elapsed += delta;
    aircraft.animate(now);
    city.update(delta);

    if (currentScene === 1) {
      cameraController.update(delta, manualCamera);
      updateProgress(Math.min(1, elapsed / 30), manualCamera
        ? "Manual camera navigation"
        : "Cinematic camera transition");
      if (elapsed > 30) finishIntro();
      return;
    }

    cameraController.update(delta, false);
    const duration = 26;
    const raw = MathUtils.clamp(elapsed / duration, 0, 1);

    if (raw < 0.22) {
      const approach = MathUtils.smoothstep(raw, 0, 0.22);
      aircraft.group.visible = true;
      if (cabin) cabin.group.visible = false;
      const planeZ = -300 + approach * 300;
      const planeY = 120 - approach * 28;
      aircraft.group.scale.setScalar(0.25 + approach * 1.1);
      aircraft.setPose(
        planePosition.set(0, planeY, planeZ),
        Math.PI,
        approach > 0.85 ? MathUtils.smoothstep(approach, 0.85, 1) : 0,
        Math.sin(approach * Math.PI) * 0.015,
      );
      desiredCamera.set(0, 18, 200);
      lookTarget.set(0, 70, 120);
      if (kicker) kicker.textContent = approach < 0.6 ? "ROPESRIC CITY / ARRIVAL" : "NEXT STOP / ROPESRIC CITY";
      if (title) title.textContent = approach < 0.6 ? "An aircraft approaches." : "The arrival is here.";
      updateProgress(approach * 0.22, "Aircraft approaching");
    } else if (raw < 0.42 && cabin) {
      const settle = MathUtils.smoothstep(raw, 0.22, 0.42);
      aircraft.group.visible = false;
      cabin.group.visible = true;
      desiredCamera.copy(cabin.cameraPosition(8));
      lookTarget.copy(cabin.windowCenter());
      if (kicker) kicker.textContent = "PASSENGER CABIN";
      if (title) title.textContent = "A window seat above the bay.";
      updateProgress(0.22 + settle * 0.2, "Cabin / window view");
    } else if (raw < 0.72 && cabin) {
      const push = MathUtils.smoothstep(raw, 0.42, 0.72);
      aircraft.group.visible = false;
      cabin.group.visible = raw < 0.5;
      const localZ = MathUtils.lerp(8, -60, push);
      desiredCamera.copy(cabin.cameraPosition(localZ));
      lookTarget.copy(push < 0.25 ? cabin.windowCenter() : cabin.cameraPosition(localZ - 60));
      if (kicker) kicker.textContent = push < 0.4 ? "THROUGH THE WINDOW" : "ROPESRIC BAY";
      if (title) title.textContent = push < 0.4 ? "Toward the skyline." : "The city opens up.";
      updateProgress(0.42 + push * 0.3, push < 0.4 ? "Window / skyline ahead" : "City aerial reveal");
    } else {
      const rise = MathUtils.smoothstep(raw, 0.72, 1);
      aircraft.group.visible = true;
      if (cabin) cabin.group.visible = false;
      aircraft.group.scale.setScalar(1);
      planePosition.set(MathUtils.lerp(-40, 60, rise), MathUtils.lerp(96, 120, rise), MathUtils.lerp(-40, -120, rise));
      aircraft.setPose(planePosition, -0.4 - rise * 0.6, 0.02, Math.sin(rise * Math.PI) * 0.06);
      desiredCamera.set(MathUtils.lerp(0, 60, rise), MathUtils.lerp(18, 200, rise), MathUtils.lerp(200, 360, rise));
      lookTarget.set(MathUtils.lerp(0, 20, rise), MathUtils.lerp(70, 30, rise), MathUtils.lerp(120, 40, rise));
      if (kicker) kicker.textContent = "GOLDEN HOUR / BAY CITY";
      if (title) title.textContent = "The whole city, from above.";
      updateProgress(0.72 + rise * 0.28, "City aerial reveal");
    }

    if (!manualCamera) {
      const blend = 1 - Math.exp(-delta * 1.6);
      engine.camera.position.lerp(desiredCamera, blend);
      engine.camera.lookAt(lookTarget);
    }

    if (raw >= 1) setScene(1);
  }

  function startAudio(): void {
    if (audioContext) return;
    audioContext = new AudioContext();
    audioGain = audioContext.createGain();
    audioGain.gain.value = 0.0001;
    audioGain.connect(audioContext.destination);
    const lowTone = audioContext.createOscillator();
    lowTone.type = "sine";
    lowTone.frequency.value = 82;
    lowTone.connect(audioGain);
    lowTone.start();
    audioGain.gain.exponentialRampToValueAtTime(0.018, audioContext.currentTime + 1);
  }

  function stopAudio(): void {
    if (!audioContext || !audioGain) return;
    audioGain.gain.cancelScheduledValues(audioContext.currentTime);
    audioGain.gain.setTargetAtTime(0.0001, audioContext.currentTime, 0.16);
  }

  setScene(0);
  pauseButton?.addEventListener("click", () => {
    paused = !paused;
    pauseButton.setAttribute("aria-pressed", String(paused));
    pauseButton.setAttribute("aria-label", paused ? "Resume cinematic" : "Pause cinematic");
    const icon = pauseButton.querySelector<HTMLElement>("[data-pause-icon]");
    if (icon) icon.textContent = paused ? "▶" : "Ⅱ";
  });

  soundButton?.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    soundButton.setAttribute("aria-pressed", String(soundEnabled));
    soundButton.setAttribute("aria-label", soundEnabled ? "Turn sound off" : "Turn sound on");
    if (soundEnabled) startAudio();
    else stopAudio();
  });

  skipButton?.addEventListener("click", () => {
    if (currentScene === 0) setScene(1);
    else finishIntro();
  });

  replayButton?.addEventListener("click", () => setScene(0));
  startButton?.addEventListener("click", beginCinematic);
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", handleVisibilityChange);
  window.addEventListener("pagehide", dispose);

  function resize(): void {
    engine.resize();
  }

  function handleVisibilityChange(): void {
    paused = document.hidden;
    if (pauseButton) pauseButton.setAttribute("aria-pressed", String(paused));
  }

  function dispose(): void {
    window.removeEventListener("resize", resize);
    document.removeEventListener("visibilitychange", handleVisibilityChange);
    window.removeEventListener("pagehide", dispose);
    cameraController?.dispose();
    composer?.dispose();
    city?.dispose();
    cabin?.dispose();
    aircraft?.dispose();
    environment?.dispose();
    engine.dispose();
    void audioContext?.close();
  }
}
