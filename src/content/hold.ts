/**
 * A press and hold control: hold Shift on a keyboard, or hold the button with a
 * finger or mouse. Letting go early starts again from zero.
 */
/**
 * How full the bar is after a share of the hold time, both from 0 to 1. It slows
 * down up to the middle of the bar, then moves at one steady speed to the end.
 */
export function barPosition(time: number): number {
  return time < 1 / 3 ? 2.25 * time * (1 - time) : 0.5 + 0.75 * (time - 1 / 3);
}

export function createHold(seconds: number, onDone: () => void): { element: HTMLElement; destroy: () => void } {
  const total = Math.max(1, seconds) * 1000;
  const element = document.createElement("div");
  element.style.cssText = "display:flex;flex-direction:column;align-items:center;gap:12px";

  const button = document.createElement("button");
  button.type = "button";
  button.className = "primary";
  // A long press on a phone must not open a menu, select text or scroll.
  button.style.cssText = "touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none";

  const note = document.createElement("p");
  note.className = "note";
  note.textContent = "Hold Shift, or press and hold the button.";
  // Scaling the fill, rather than resizing it, keeps the motion smooth.
  const bar = document.createElement("div");
  bar.setAttribute("aria-hidden", "true");
  bar.style.cssText = "width:220px;height:6px;border-radius:999px;overflow:hidden;background:rgba(128,128,128,0.35)";
  const fill = document.createElement("div");
  fill.style.cssText = "width:100%;height:100%;background:currentColor;transform-origin:left;transform:scaleX(0)";
  bar.appendChild(fill);
  element.append(button, bar, note);

  // Which inputs are down right now; the clock runs while any one of them is.
  const held = new Set<string>();
  let started = 0;
  let frame = 0;
  let done = false;

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    if (done) return;
    button.textContent = "Hold to unlock";
    fill.style.transform = "scaleX(0)";
  };
  const tick = () => {
    const left = total - (performance.now() - started);
    if (left > 0) {
      button.textContent = "Keep holding";
      fill.style.transform = `scaleX(${barPosition(1 - left / total)})`;
      frame = requestAnimationFrame(tick);
      return;
    }
    done = true;
    stop();
    button.textContent = "Unlocked";
    fill.style.transform = "scaleX(1)";
    button.disabled = true;
    onDone();
  };
  const press = (source: string) => {
    if (done) return;
    held.add(source);
    if (frame) return;
    started = performance.now();
    tick();
  };
  const release = (source: string) => {
    held.delete(source);
    if (held.size === 0) stop();
  };
  const releaseAll = () => {
    held.clear();
    stop();
  };

  // Only real input counts, so a page script cannot fake the hold.
  const keydown = (e: KeyboardEvent) => e.isTrusted && e.key === "Shift" && !e.repeat && press(e.code);
  const keyup = (e: KeyboardEvent) => e.key === "Shift" && release(e.code);
  window.addEventListener("keydown", keydown, true);
  window.addEventListener("keyup", keyup, true);
  window.addEventListener("blur", releaseAll);
  document.addEventListener("visibilitychange", releaseAll);
  button.addEventListener("pointerdown", (e) => e.isTrusted && e.button === 0 && press("pointer"));
  for (const name of ["pointerup", "pointercancel", "pointerleave"]) {
    button.addEventListener(name, () => release("pointer"));
  }
  button.addEventListener("contextmenu", (e) => e.preventDefault());
  stop();

  return {
    element,
    destroy() {
      releaseAll();
      window.removeEventListener("keydown", keydown, true);
      window.removeEventListener("keyup", keyup, true);
      window.removeEventListener("blur", releaseAll);
      document.removeEventListener("visibilitychange", releaseAll);
    },
  };
}
