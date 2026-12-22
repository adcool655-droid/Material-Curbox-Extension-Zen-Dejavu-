/**
 * A press and hold control: hold Shift on a keyboard, or hold the button with a
 * finger or mouse. Letting go early starts again from zero.
 */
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
  note.textContent = `Hold Shift, or press and hold the button, for ${Math.ceil(total / 1000)} seconds.`;
  element.append(button, note);

  // Which inputs are down right now; the clock runs while any one of them is.
  const held = new Set<string>();
  let started = 0;
  let timer: ReturnType<typeof setInterval> | null = null;
  let done = false;

  const stop = () => {
    if (timer) clearInterval(timer);
    timer = null;
    if (!done) button.textContent = "Hold to unlock";
  };
  const tick = () => {
    const left = total - (performance.now() - started);
    if (left > 0) {
      button.textContent = `Keep holding: ${Math.ceil(left / 1000)}`;
      return;
    }
    done = true;
    stop();
    button.textContent = "Unlocked";
    button.disabled = true;
    onDone();
  };
  const press = (source: string) => {
    if (done) return;
    held.add(source);
    if (timer) return;
    started = performance.now();
    timer = setInterval(tick, 100);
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
