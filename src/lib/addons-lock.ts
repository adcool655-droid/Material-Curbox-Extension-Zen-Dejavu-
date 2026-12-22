import { browser } from "#imports";

/** Guards the browser's add-ons page behind the same hold as blocked sites. */
export interface AddonsLock {
  enabled: boolean;
  seconds: number;
  /** The add-ons page is open to me until then. */
  openUntil: number;
}

export const ADDONS_OPEN_MS = 2 * 60_000;
const KEY = "addonsLock";
const PAGES = /^(about:addons|chrome:\/\/extensions)/;

export async function getAddonsLock(): Promise<AddonsLock> {
  const stored = (await browser.storage.local.get(KEY))[KEY] as Partial<AddonsLock> | undefined;
  return { enabled: false, seconds: 30, openUntil: 0, ...stored };
}

export async function setAddonsLock(change: Partial<AddonsLock>): Promise<AddonsLock> {
  const next = { ...(await getAddonsLock()), ...change };
  await browser.storage.local.set({ [KEY]: next });
  return next;
}

/** Swaps an add-ons tab for the hold page while the lock is on. */
export async function guardTab(tabId: number, url: string | undefined): Promise<void> {
  if (!url || !PAGES.test(url)) return;
  const lock = await getAddonsLock();
  if (!lock.enabled || Date.now() < lock.openUntil) return;
  // Open the hold page first, so closing the last tab cannot close the window.
  await browser.tabs.create({ url: browser.runtime.getURL("/gate.html" as never) });
  await browser.tabs.remove(tabId);
}
