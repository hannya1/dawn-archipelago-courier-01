// Keyboard and mouse: WASD/arrows fly, Shift/Ctrl work the throttle,
// dragging the mouse looks around, C swaps chase and cockpit views.

export function makeInput(canvas, hooks) {
  const keys = new Set();
  const input = {
    lookYaw: 0, lookPitch: 0, dragging: false,
    controls() {
      const pitch = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0)
        - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
      const roll = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0)
        - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
      const throttle = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1 : 0)
        - (keys.has('ControlLeft') || keys.has('ControlRight') ? 1 : 0);
      return { pitch, roll, throttle };
    },
  };

  addEventListener('keydown', (event) => {
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'KeyC') hooks.toggleView();
    if (event.code === 'KeyP') hooks.togglePause();
    if (event.code === 'KeyR') hooks.restart();
    if (event.code === 'KeyM') hooks.toggleSound();
    if (event.code === 'Enter' || event.code === 'Space') hooks.confirm();
  });
  addEventListener('keyup', (event) => keys.delete(event.code));
  addEventListener('blur', () => keys.clear());

  let lastX = 0;
  let lastY = 0;
  canvas.addEventListener('pointerdown', (event) => {
    input.dragging = true;
    lastX = event.clientX;
    lastY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
    hooks.confirm();
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!input.dragging) return;
    input.lookYaw = clampLook(input.lookYaw + (event.clientX - lastX) * 0.0035, 1.15);
    input.lookPitch = clampLook(input.lookPitch + (event.clientY - lastY) * 0.0028, 0.55);
    lastX = event.clientX;
    lastY = event.clientY;
  });
  const release = () => { input.dragging = false; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  return input;
}

const clampLook = (v, limit) => Math.min(limit, Math.max(-limit, v));

// The look offset eases back to centre when the mouse is released.
export function easeLook(input, dt) {
  if (input.dragging) return;
  const decay = Math.exp(-dt * 2.2);
  input.lookYaw *= decay;
  input.lookPitch *= decay;
}
