// Boot and the loop: input is read every frame, the garden is updated, and the renderer paints
// what is there. Without ?shot it runs the playable game; with ?shot=plant|grow|harvest|tools it
// stages a deterministic scene, paints it and sets window.__shotReady for a screenshot. A few
// debug hooks on window.__vv let a scripted play (or a tester) drive the tools and days.
import { createGarden, TOOL_FERTILIZE, TOOL_HARVEST, TOOL_PLANT, TOOL_SHOVEL, TOOL_WATER } from './garden.js';
import { createRenderer } from './render3d.js';
import { createInput } from './input.js';
import { createUI } from './ui.js';
import { startLoop } from './loop.js';
import { stageShot } from './shots.js';
import { createRandom } from './random.js';
import { CROPS } from './config.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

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

const input = createInput(canvas, { orbit, zoom });
const garden = createGarden(createRandom(seed));
// the end-of-day cooldown is shared between the day button and the loop's per-frame tick,
// so it lives on a mutable holder the loop mutates in place.
const loopState = { endDayCooldown: 0 };

function runShot(name) {
  const { garden: sgarden, flags } = stageShot(name, seed);
  // stage the garden into the live object
  garden.reset();
  for (let i = 0; i < garden.beds.length; i += 1) {
    garden.beds[i].plant = sgarden.beds[i].plant;
    garden.beds[i].moisture = sgarden.beds[i].moisture;
  }
  garden.state.coins = sgarden.state.coins;
  garden.state.score = sgarden.state.score;
  garden.state.day = sgarden.state.day;
  garden.state.weather = sgarden.state.weather;
  garden.state.harvested = sgarden.state.harvested;
  garden.state.orders.length = 0;
  for (const o of sgarden.state.orders) garden.state.orders.push({ ...o });

  renderer.sync(garden);
  input.pickTool(flags.tool);
  if (flags.waterBed !== undefined) renderer.waterBed(garden.beds[flags.waterBed]);
  if (flags.sparkleBed !== undefined) renderer.harvestBed(garden.beds[flags.sparkleBed]);
  ui.setHint(flags.showHint);

  // paint synchronously so a capture that fires on load sees the staged scene
  const dt0 = 0.016;
  renderer.frame(dt0);
  ui.render(garden, input.state.selectedTool, input.state.selectedCrop);
  renderer.render(garden, garden.state.day);

  let painted = 1;
  let lastTime = performance.now();
  function paint(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    renderer.frame(dt);
    ui.render(garden, input.state.selectedTool, input.state.selectedCrop);
    renderer.render(garden, garden.state.day);
    painted += 1;
    if (painted < 4) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function applyTool(bed, tool) {
  if (tool === TOOL_PLANT) {
    const name = garden.plantBed(bed, cropKey(input.state.selectedCrop));
    if (name) beep(440);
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
      renderer.harvestBed(bed);
      beep(660);
    }
  } else if (tool === TOOL_SHOVEL) {
    if (garden.shovelBed(bed)) beep(300);
  }
}

function cropKey(id) {
  return CROPS[id].key;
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
  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyM') {
      audioOn = !audioOn;
      if (audioOn) beep(700);
    }
    if (event.code === 'Enter' && garden.state.seasonOver) {
      garden.reset();
      ui.hidePanel();
    }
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
function pickBed(clientX, clientY) {
  const ndc = new THREE.Vector2(
    (clientX / window.innerWidth) * 2 - 1,
    -(clientY / window.innerHeight) * 2 + 1,
  );
  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(ndc, renderer.camera);
  const hits = raycaster.intersectObjects(renderer.bedMeshes, false);
  if (hits.length === 0) return null;
  const idx = hits[0].object.userData.bedIndex;
  return idx === undefined ? null : garden.beds[idx];
}

if (shot) runShot(shot);
else runGame();