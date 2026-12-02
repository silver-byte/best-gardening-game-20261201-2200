// The animation-loop body: one render pass per rAF, ~16.7ms at the 60fps target. This
// module owns the per-frame stepping (the end-of-day cooldown, the renderer frame, the UI
// overlay and the scene render) and schedules the next frame. main.js supplies the live
// garden, renderer, ui and input via a handle, plus a shared state object whose
// endDayCooldown the loop decrements each frame, so the loop stays independent of boot.
export function startLoop(state, handle) {
  let lastTime = performance.now();

  // Frame budget: one render pass per rAF, ~16.7ms at the 60fps target.
  function tick(dt) {
    if (state.endDayCooldown > 0) state.endDayCooldown -= dt;
    handle.renderer.frame(dt);
    handle.ui.render(handle.garden, handle.input.state.selectedTool, handle.input.state.selectedCrop);
    handle.renderer.render(handle.garden.state.day, handle.input.state.selectedTool);
  }
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    tick(dt);
  }
  requestAnimationFrame(loop);
}
