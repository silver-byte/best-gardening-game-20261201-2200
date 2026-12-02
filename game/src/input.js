// Keyboard and pointer input. Number keys 1-4 pick the crop to plant; letter keys pick the
// active tool; dragging on empty space orbits the camera, and the wheel zooms. Clicking
// a bed applies the active tool through the callback the loop sets.
import { CROPS, TOOLS } from './config.js';

const CROP_KEYS = { Digit1: 1, Digit2: 2, Digit3: 3, Digit4: 4 };

function cropForKey(key) {
  for (const id of Object.keys(CROPS)) {
    if (CROPS[id].key === key) return id;
  }
  return 'tomato';
}

export function createInput(canvas, hooks) {
  const orbit = hooks.orbit;
  const zoom = hooks.zoom;
  const state = {
    selectedTool: 'plant',
    selectedCrop: 'tomato',
    justClicked: false,
    clickX: 0,
    clickY: 0,
  };

  function pickTool(id) {
    state.selectedTool = id;
  }

  window.addEventListener('keydown', (event) => {
    if (CROP_KEYS[event.code]) {
      state.selectedCrop = cropForKey(CROP_KEYS[event.code]);
      state.selectedTool = 'plant';
      event.preventDefault();
      return;
    }
    for (const tool of TOOLS) {
      if (tool.key === event.code) {
        state.selectedTool = tool.id;
        event.preventDefault();
        return;
      }
    }
  });

  let lastX = 0;
  let lastY = 0;
  let dragging = false;

  canvas.addEventListener('pointerdown', (event) => {
    lastX = event.clientX;
    lastY = event.clientY;
    state.justClicked = true;
    state.clickX = event.clientX;
    state.clickY = event.clientY;
    dragging = true;
    canvas.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  canvas.addEventListener('pointermove', (event) => {
    const dx = event.clientX - lastX;
    const dy = event.clientY - lastY;
    lastX = event.clientX;
    lastY = event.clientY;
    if (dragging) {
      orbit(dx, dy);
      state.justClicked = false;
    }
  });
  canvas.addEventListener('pointerup', () => {
    dragging = false;
  });
  canvas.addEventListener('wheel', (event) => {
    zoom(event.deltaY);
  }, { passive: false });

  return {
    state,
    pickTool,
    takeClick() {
      const c = state.justClicked;
      state.justClicked = false;
      return c;
    },
    get position() {
      return { x: state.clickX, y: state.clickY };
    },
  };
}