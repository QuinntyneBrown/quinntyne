import { invalid } from "./focus.js";
export function element(tag, text = "", classes = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = classes;
  return node;
}
export function link(name, href) {
  const a = element("a", name);
  a.href = href;
  return a;
}
export function chevronRight(size) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", size);
  svg.setAttribute("height", size);
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(svg.namespaceURI, "path");
  path.setAttribute("d", "m9 18 6-6-6-6");
  svg.append(path);
  return svg;
}
export function inspect(title, body) {
  const dialog = element("dialog");
  dialog.setAttribute("aria-label", title);
  const text = element("article");
  text.append(element("p", body || "No description."));
  dialog.append(
    element("h2", title),
    text,
    button("Close", () => dialog.close()),
  );
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}
export function button(name, action) {
  const b = element("button", name, "btn");
  b.type = "button";
  b.onclick = action;
  return b;
}
export function editor(title, fields, save, caption = "Save", secondary) {
  const dialog = element("dialog");
  dialog.setAttribute("aria-label", title);
  const form = element("form", "", "stack");
  form.append(element("h2", title));
  for (const [key, label, value = "", type = "text"] of fields) {
    const field = element("label", label, "field");
    const input = element(
      Array.isArray(type)
        ? "select"
        : type === "textarea"
          ? "textarea"
          : "input",
      "",
      "input",
    );
    if (Array.isArray(type)) {
      input.setAttribute("aria-label", label);
      for (const option of type) input.add(new Option(option, option));
    }
    if (input.tagName === "INPUT") input.type = type;
    input.name = key;
    input.maxLength = type === "textarea" ? 4000 : 300;
    input.value = value;
    field.append(input);
    form.append(field);
  }
  const error = element("div");
  error.id = "form-error-" + crypto.randomUUID();
  error.setAttribute("role", "alert");
  const submit = element("button", caption, "btn btn--primary");
  submit.type = "submit";
  const actions = element("div", "", "actions");
  const cancel = button("Cancel", () => dialog.close());
  actions.append(cancel, submit);
  const other = element("button", secondary, "btn");
  if (secondary) actions.append(other);
  form.append(error, actions);
  form.addEventListener(
    "invalid",
    (e) => invalid(e.target, error, e.target.validationMessage),
    true,
  );
  dialog.append(form);
  document.body.append(dialog);
  dialog.onclose = () => dialog.remove();
  dialog.oncancel = (e) => {
    if (submit.disabled) e.preventDefault();
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (submit.disabled) return;
    const values = Object.fromEntries(new FormData(form));
    for (const [key, label] of fields) {
      if (form.elements.namedItem(key).disabled) continue;
      values[key] = values[key].trim();
      if (!values[key]) {
        error.textContent = "Enter a value for " + label.toLowerCase() + ".";
        form.elements.namedItem(key).setAttribute("aria-describedby", error.id);
        invalid(form.elements.namedItem(key), error, error.textContent);
        return;
      }
    }
    submit.disabled = cancel.disabled = other.disabled = true;
    error.textContent = "";
    try {
      await save(values, e.submitter === other);
      dialog.close();
      dialog.remove();
    } catch {
      error.textContent = "Could not save. Check your input and try again.";
      submit.textContent = "Try again";
    } finally {
      submit.disabled = cancel.disabled = other.disabled = false;
    }
  };
  dialog.showModal();
  form.elements[0].focus();
  return dialog;
}
export function paged(container, rows, draw) {
  const size = 50;
  if (rows.length <= size) {
    for (const row of rows) draw(row, container);
    return;
  }
  const list = element(
    "div",
    "",
    container.classList.contains("frames") ? "frames" : "stack",
  );
  list.classList.add("paged-list");
  const controls = element("div", "", "actions");
  const position = element("span");
  position.setAttribute("aria-live", "polite");
  let offset = 0;
  const previous = button("Previous page", () => render(offset - size));
  const next = button("Next page", () => render(offset + size));
  controls.append(previous, position, next);
  function render(start) {
    offset = start;
    list.replaceChildren();
    for (const row of rows.slice(start, start + size)) draw(row, list);
    previous.disabled = start === 0;
    next.disabled = start + size >= rows.length;
    position.textContent =
      start +
      1 +
      "–" +
      Math.min(rows.length, start + size) +
      " of " +
      rows.length;
  }
  container.append(controls, list);
  render(0);
}
export async function panel(parent, load) {
  const card = element("section", "Loading…", "card stack");
  parent.append(card);
  async function refresh() {
    try {
      await load(card, refresh);
    } catch {
      card.replaceChildren(
        "Unavailable. Saved work remains on this device.",
        button("Retry", refresh),
      );
    }
  }
  await refresh();
}
