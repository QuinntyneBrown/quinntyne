import { button, element } from "./forms.js";

let disconnected = false;
const original = new Map();
export function offline() {
  return disconnected || !navigator.onLine;
}

function restrict() {
  for (const field of document.querySelectorAll(
    "main input,main textarea,main select,main button,dialog:not(#drawer) input:not([type=search]),dialog:not(#drawer) textarea,dialog:not(#drawer) select,dialog[open] button[type=submit]",
  )) {
    if (field.closest("[data-recovery]") || original.has(field)) continue;
    original.set(field, field.disabled);
    field.disabled = true;
  }
}
const observer = new MutationObserver(restrict);
async function reconnect() {
  try {
    const response = await fetch("/api/access", {
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw Error();
    const access = await response.json();
    if (
      access.viewer !== JSON.parse(document.body.dataset.access).viewer ||
      access.readOnly !== JSON.parse(document.body.dataset.access).readOnly
    ) {
      location.reload();
      return;
    }
    disconnected = false;
    observer.disconnect();
    for (const [field, disabled] of original) field.disabled = disabled;
    original.clear();
    document
      .querySelectorAll("[data-recovery]")
      .forEach((card) => card.remove());
  } catch {
    for (const text of document.querySelectorAll("[data-recovery] span"))
      text.textContent = "Still offline. Saved work remains on this device.";
  }
}
export function connectionError() {
  if (document.querySelector("[data-recovery]")) return;
  const parent =
    document.querySelector("dialog[open]") || document.querySelector("main");
  const banner = element("div", "", "card actions");
  banner.dataset.recovery = "true";
  banner.setAttribute("role", "alert");
  banner.append(
    element(
      "span",
      disconnected
        ? "Offline · Saved copy"
        : "Saved work remains on this device.",
    ),
    button(disconnected ? "Reconnect" : "Try again", async () => {
      await reconnect();
      if (parent.tagName === "MAIN" && !disconnected) location.reload();
    }),
  );
  parent.prepend(banner);
}
function disconnect() {
  disconnected = true;
  connectionError();
  restrict();
  observer.observe(document.body, { childList: true, subtree: true });
}
window.addEventListener("offline", disconnect);
document.addEventListener(
  "close",
  (e) => {
    if (disconnected && e.target.matches("dialog")) {
      e.target.querySelector("[data-recovery]")?.remove();
      connectionError();
    }
  },
  true,
);
if (!navigator.onLine) disconnect();
