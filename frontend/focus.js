document.addEventListener("keydown", (event) => {
  if (event.key !== "Tab") return;
  const dialog = event.target.closest("dialog[open]");
  if (!dialog) return;
  const items = [
    ...dialog.querySelectorAll(
      'button,a[href],input,select,textarea,[tabindex="0"]',
    ),
  ].filter((el) => !el.disabled && el.getClientRects().length);
  if (!items.length) return;
  const from = event.shiftKey ? items[0] : items.at(-1);
  const to = event.shiftKey ? items.at(-1) : items[0];
  if (document.activeElement === from) {
    event.preventDefault();
    to.focus();
  }
});
export function invalid(field, error, message) {
  if (!error.id) error.id = "validation-" + crypto.randomUUID();
  error.textContent = message;
  field.setAttribute("aria-invalid", "true");
  field.setAttribute("aria-describedby", error.id);
  field.addEventListener(
    "input",
    () => {
      error.textContent = "";
      field.removeAttribute("aria-invalid");
      field.removeAttribute("aria-describedby");
    },
    { once: true },
  );
  field.focus();
}
