/**
 * Keyboard and pointer input. Keys that matter are captured once on keydown,
 * the pointer's position is converted into canvas coordinates on pointermove,
 * and a frame reads one immutable snapshot: arrows (or A/D) steer, SPACE or a
 * held mouse button dives, ENTER starts and R restarts. Nothing waits a frame.
 */
export function createInputController(canvas) {
  const held = new Set();
  const pressed = new Set();
  let pointerX = null;
  let pointerHeld = false;
  let pointerSeen = false;

  const steerLeft = new Set(['ArrowLeft', 'KeyA']);
  const steerRight = new Set(['ArrowRight', 'KeyD']);
  const captured = new Set([
    'ArrowLeft',
    'ArrowRight',
    'KeyA',
    'KeyD',
    'Space',
    'Enter',
    'KeyR',
  ]);

  function toCanvasX(event) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0) return null;
    const scale = canvas.width / rect.width;
    return (event.clientX - rect.left) * scale;
  }

  function onKeyDown(event) {
    if (captured.has(event.code)) event.preventDefault();
    if (!held.has(event.code)) pressed.add(event.code);
    held.add(event.code);
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onPointerMove(event) {
    const x = toCanvasX(event);
    if (x === null) return;
    pointerX = x;
    pointerSeen = true;
  }

  function onPointerDown(event) {
    const x = toCanvasX(event);
    if (x !== null) {
      pointerX = x;
      pointerSeen = true;
    }
    pointerHeld = true;
    if (canvas.setPointerCapture) {
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        // A synthetic event may have no live pointer to capture; steering still works.
      }
    }
  }

  function onPointerUp() {
    pointerHeld = false;
  }

  function onBlur() {
    held.clear();
    pointerHeld = false;
  }

  window.addEventListener('keydown', onKeyDown, { passive: false });
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);

  function snapshot() {
    let axis = 0;
    for (const code of steerLeft) if (held.has(code)) axis -= 1;
    for (const code of steerRight) if (held.has(code)) axis += 1;
    const steeringWithKeys = axis !== 0;
    return {
      axis,
      targetX: steeringWithKeys || !pointerSeen ? null : pointerX,
      diving: held.has('Space') || pointerHeld,
    };
  }

  function consumePress(code) {
    if (!pressed.has(code)) return false;
    pressed.delete(code);
    return true;
  }

  function endFrame() {
    pressed.clear();
  }

  function destroy() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
  }

  return { snapshot, consumePress, endFrame, destroy };
}
