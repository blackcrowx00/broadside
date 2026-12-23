// A button you can tap while the other thumb steers. With a second finger down, the browser never sends a `click`,
// so this acts as the finger lifts off the button. The click that a lone finger or a mouse sends after that is
// dropped, so one tap acts once and never also presses a button on the screen that just opened.
const AFTER_MS = 400;
export function onTap(el, act) {
  let finger = null, acted = -Infinity;
  el.addEventListener('pointerdown', e => { if (e.button === 0) finger = e.pointerId; });
  el.addEventListener('pointercancel', () => { finger = null; });
  el.addEventListener('pointerup', e => {
    if (e.pointerId !== finger) return;
    finger = null;
    const r = el.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return; // slid off: no tap
    acted = e.timeStamp;
    act();
  });
  addEventListener('pointerdown', () => { acted = -Infinity; }, true); // a new touch is a new tap
  addEventListener('click', e => { if (e.detail > 0 && e.timeStamp - acted < AFTER_MS) { e.preventDefault(); e.stopPropagation(); } }, true);
  el.addEventListener('click', act); // the keyboard, and VoiceOver
}
