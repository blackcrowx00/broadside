// Keyboard steering (MOVE-7): arrow keys and WASD; diagonals scaled to length 1.
export const KEY_DIRS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

export function keyVector(held) {
  let x = 0, y = 0;
  const seen = new Set();
  for (const code of held) {
    const d = KEY_DIRS[code];
    if (!d) continue;
    const id = d.join();
    if (seen.has(id)) continue; // W and ArrowUp together are still one "up"
    seen.add(id);
    x += d[0]; y += d[1];
  }
  const len = Math.hypot(x, y);
  return len ? { mx: x / len, my: y / len } : { mx: 0, my: 0 };
}

export const isPauseKey = code => code === 'KeyP' || code === 'Escape';
