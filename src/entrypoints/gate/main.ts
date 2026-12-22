import { createHold } from "../../content/hold";
import { ADDONS_OPEN_MS, getAddonsLock, setAddonsLock } from "../../lib/addons-lock";

const message = document.getElementById("message")!;

void getAddonsLock().then(({ seconds }) => {
  const hold = createHold(seconds, () => {
    void setAddonsLock({ openUntil: Date.now() + ADDONS_OPEN_MS }).then(() => {
      // Extensions are not allowed to open about:addons, so I open it myself.
      message.textContent = `Unlocked for ${ADDONS_OPEN_MS / 60_000} minutes. Press Ctrl+Shift+A to open the add-ons page.`;
      hold.destroy();
      hold.element.remove();
    });
  });
  message.after(hold.element);
});
