import { useEffect, useRef, useState } from "react";
import { createHold } from "../content/hold";
import { getAddonsLock, setAddonsLock, type AddonsLock } from "../lib/addons-lock";
import { btnPrimary, btnOutline, inputCls } from "./components";

export function AddonsLockCard() {
  const [lock, setLock] = useState<AddonsLock | null>(null);
  const [turningOff, setTurningOff] = useState(false);
  const [seconds, setSeconds] = useState("30");
  const slot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void getAddonsLock().then((value) => {
      setLock(value);
      setSeconds(String(value.seconds));
    });
  }, []);

  // Turning the lock off takes the same hold as getting past it.
  useEffect(() => {
    if (!turningOff || !lock || !slot.current) return;
    const hold = createHold(lock.seconds, () => {
      void setAddonsLock({ enabled: false, openUntil: 0 }).then((value) => {
        setLock(value);
        setTurningOff(false);
      });
    });
    hold.element.querySelector("button")!.className = btnOutline;
    slot.current.appendChild(hold.element);
    return () => {
      hold.destroy();
      hold.element.remove();
    };
  }, [turningOff, lock]);

  if (!lock) return null;
  const chosen = Math.min(600, Math.max(1, Math.floor(Number(seconds)) || 30));
  // While the lock is on, the hold can only get longer.
  const next = lock.enabled ? Math.max(lock.seconds, chosen) : chosen;
  const save = () =>
    void setAddonsLock({ enabled: true, seconds: next, openUntil: 0 }).then((value) => {
      setLock(value);
      setSeconds(String(value.seconds));
    });

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-medium text-ink">Add-ons page lock</h2>
      <p className="text-xs text-muted">
        Makes me hold Shift before the add-ons page opens. Desktop only. It cannot stop removing Curbox from the toolbar menu.
      </p>
      <label className="flex items-center gap-2 text-sm">
        Hold for
        <input type="number" min={1} max={600} value={seconds} onChange={(e) => setSeconds(e.target.value)} className={`${inputCls} w-24`} />
        seconds
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btnPrimary} onClick={save}>{lock.enabled ? "Save longer hold" : "Turn on lock"}</button>
        {lock.enabled && !turningOff && (
          <button type="button" className={btnOutline} onClick={() => setTurningOff(true)}>Turn off</button>
        )}
      </div>
      {lock.enabled && <p className="text-xs text-muted">The lock is on: {lock.seconds} seconds.</p>}
      {turningOff && <div ref={slot} />}
    </section>
  );
}
