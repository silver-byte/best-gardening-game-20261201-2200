// Boot and the loop: input is read every frame, the garden is updated, and the renderer paints
// what is there. Without ?shot it runs the playable game; with ?shot=start|play|end it
// stages a deterministic scene, paints it and sets window.__shotReady for a screenshot. A few
// debug hooks on window.__vv let a scripted play (or a tester) drive the tools and days.
import { createGarden, TOOL_FERTILIZE, TOOL_HARVEST, TOOL_PLANT, TOOL_SHOVEL, TOOL_WATER } from './garden.js';
import { createRenderer } from './render3d.js';
import { createInput } from './input.js';
import { createUI } from './ui.js';
import { startLoop } from './loop.js';
import { stageShot } from './shots.js';
import { createRandom } from './random.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : shot ? 1 : Math.floor(Math.random() * 4294967296);
const staged = stageShot(shot, seed);

const canvas = document.getElementById('game');
const ui = createUI();
const renderer = createRenderer(canvas);

// camera orbit/zoom wiring
function orbit(dx, dy) {
  const sp = renderer.camera;
  const azimuth = sp.userData.azimuth = (sp.userData.azimuth ?? 0.6) - dx * 0.004;
  const polar = sp.userData.polar = Math.max(0.4, Math.min(1.3, (sp.userData.polar ?? 1.0) - dy * 0.003));
  const radius = sp.userData.radius ?? 15;
  sp.position.set(
    Math.cos(azimuth) * Math.sin(polar) * radius,
    Math.cos(polar) * radius + radius * 0.4,
    Math.sin(azimuth) * Math.sin(polar) * radius,
  );
  sp.lookAt(0, 0.6, 0);
}
function zoom(dy) {
  const sp = renderer.camera;
  const radius = sp.userData.radius = Math.max(8, Math.min(24, (sp.userData.radius ?? 15) + dy * 0.01));
  orbit(0, 0);
}

const input = staged ? null : createInput(canvas, { orbit, zoom });
const garden = staged?.garden ?? createGarden(createRandom(seed));
// the end-of-day cooldown is shared between the day button and the loop's per-frame tick,
// so it lives on a mutable holder the loop mutates in place.
const loopState = { endDayCooldown: 0 };

function runShot({ flags }) {
  renderer.sync(garden);
  if (flags.pouring !== undefined) renderer.waterBed(garden.beds[flags.pouring], createRandom(seed));
  ui.setHint(flags.showHint);
  ui.render(garden, flags.tool, 'tomato');
  if (garden.state.seasonOver) ui.seasonOver(garden, false);
  renderer.render(garden.state.day, flags.tool);
  window.addEventListener('resize', () => renderer.render(garden.state.day, flags.tool));
  window.__shotReady = true;
}

function applyTool(bed, tool) {
  if (tool === TOOL_PLANT) {
    const name = garden.plantBed(bed, input.state.selectedCrop);
    if (name) {
      renderer.sync(garden);
      beep(440);
    }
  } else if (tool === TOOL_WATER) {
    if (garden.waterBed(bed)) {
      renderer.waterBed(bed);
      beep(520);
    }
  } else if (tool === TOOL_FERTILIZE) {
    if (garden.fertilizeBed(bed)) beep(580);
  } else if (tool === TOOL_HARVEST) {
    const crop = garden.harvestBed(bed);
    if (crop) {
      renderer.sync(garden);
      renderer.harvestBed(bed);
      beep(660);
    }
  } else if (tool === TOOL_SHOVEL) {
    if (garden.shovelBed(bed)) {
      renderer.sync(garden);
      beep(300);
    }
  }
}

// ---- tiny WebAudio blips, off by default (M toggles) ----
let audioOn = false;
let audioCtx = null;
function beep(freq) {
  if (!audioOn) return;
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.12);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + 0.12);
}

// ---- day advance & season overlay ----
function endDay() {
  if (garden.state.seasonOver) return;
  garden.stepDay();
  renderer.sync(garden);
  if (garden.state.seasonOver) ui.seasonOver(garden);
  else beep(720);
}

function runGame() {
  const inputCtrl = input;
  ui.bindTools(inputCtrl, garden);
  function restart() {
    if (!garden.state.seasonOver) return;
    garden.reset();
    renderer.sync(garden);
    ui.hidePanel();
    ui.setHint(true);
    inputCtrl.state.selectedCrop = 'tomato';
    inputCtrl.pickTool(TOOL_PLANT);
  }
  ui.restartButtonEl.addEventListener('click', restart);
  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyM') {
      audioOn = !audioOn;
      if (audioOn) beep(700);
    }
    if (event.code === 'Enter') restart();
  });

  ui.dayButtonEl.addEventListener('click', () => {
    if (loopState.endDayCooldown <= 0) {
      endDay();
      loopState.endDayCooldown = 0.3;
    }
  });

  // click to apply the tool to a bed
  canvas.addEventListener('pointerdown', (event) => {
    const click = inputCtrl.takeClick();
    if (!click) return;
    const bed = pickBed(event.clientX, event.clientY);
    if (bed) applyTool(bed, inputCtrl.state.selectedTool);
  });
  function hover(event) {
    if (event.pointerType === 'touch' || event.buttons) {
      ui.hoverBed(null);
      return;
    }
    ui.hoverBed(pickBed(event.clientX, event.clientY), event.clientX, event.clientY);
  }
  canvas.addEventListener('pointermove', hover);
  canvas.addEventListener('pointerup', hover);
  canvas.addEventListener('wheel', hover);
  canvas.addEventListener('pointerleave', () => ui.hoverBed(null));

  // expose debug hooks for scripted play
  window.__vv = {
    garden,
    renderer,
    plant(crop) { return garden.plantBed(garden.beds[0], crop); },
    water(i) { return garden.waterBed(garden.beds[i ?? 0]); },
    endDay,
    stepDay: endDay,
    state: () => garden.state,
  };

  // Frame budget: the animation-loop body lives in loop.js; hand it a live handle so the
  // end-of-day cooldown, renderer, ui and input are shared with the rest of main.js.
  startLoop(loopState, {
    garden,
    renderer,
    ui,
    input: inputCtrl,
  });
}

// pick the bed under a screen point by a raycast against the bed meshes
const raycaster = new THREE.Raycaster();
function pickBed(clientX, clientY) {
  const ndc = new THREE.Vector2(
    (clientX / window.innerWidth) * 2 - 1,
    -(clientY / window.innerHeight) * 2 + 1,
  );
  renderer.camera.updateMatrixWorld();
  raycaster.setFromCamera(ndc, renderer.camera);
  const hits = raycaster.intersectObjects(renderer.bedMeshes, false);
  if (hits.length === 0) return null;
  const idx = hits[0].object.userData.bedIndex;
  return idx === undefined ? null : garden.beds[idx];
}

if (staged) runShot(staged);
else runGame();
