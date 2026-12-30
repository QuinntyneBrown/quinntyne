import { pages, title } from "./pages.js";
import { request } from "./records.js";

const trigger = document.createElement("button");
const viewer = JSON.parse(document.body.dataset.access).viewer;
trigger.className = "btn btn--ghost";
trigger.classList.add("workspace-search-trigger");
trigger.setAttribute("aria-label", "Search workspace");
trigger.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16">
  <circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>
</svg><span class="today-search-label">Search</span><span class="search-label">Search workspace</span><kbd aria-hidden="true">⌘ K</kbd>`;
trigger.setAttribute("aria-keyshortcuts", "Control+k Meta+k");
document.querySelector(".topbar__spacer").after(trigger);
const dialog = document.createElement("dialog");
dialog.setAttribute("aria-label", "Search workspace");
dialog.innerHTML = `<div class="stack">
  <div class="page-header"><h2>Search workspace</h2><button class="btn">Close</button></div>
  <input type="search" class="input" aria-label="Find pages and records" autofocus>
  <div aria-live="polite"></div><div class="results"></div>
</div>`;
document.body.append(dialog);
const input = dialog.querySelector("input");
const status = dialog.querySelector("[aria-live]");
const results = dialog.querySelector(".results");
const pageLinks = pages
  .filter((key) => !viewer || ["today", "calendar"].includes(key))
  .map((key) => ({ name: title(key), href: "/" + key, type: "Page" }));
let links, loading, failed;
function render() {
  const query = input.value.trim().toLowerCase();
  const focused = results.contains(document.activeElement)
    ? document.activeElement
    : null;
  results.replaceChildren();
  status.replaceChildren();
  if (input.value.length > 120) {
    input.setAttribute("aria-invalid", "true");
    status.textContent = "Enter up to 120 characters.";
    return;
  }
  input.removeAttribute("aria-invalid");
  if (loading) status.textContent = "Searching…";
  if (failed) status.textContent = "Records unavailable. Showing pages only.";
  for (const { name, href, type } of links) {
    if (results.childElementCount >= 100) {
      status.textContent = "Showing the first 100 results. Refine your search.";
      break;
    }
    if (!name.toLowerCase().includes(query)) continue;
    const a = document.createElement("a");
    a.className = "nav-link";
    a.href = href;
    a.onclick = () => dialog.close();
    const label = document.createElement("span");
    label.textContent = name;
    a.append(label, type);
    results.append(a);
  }
  if (!results.childElementCount && !loading) {
    const clear = document.createElement("button");
    clear.className = "btn";
    clear.textContent = "Clear search";
    clear.onclick = () => {
      input.value = "";
      render();
      input.focus();
    };
    const empty = document.createElement("p");
    empty.textContent = "No matches";
    status.append(empty, clear);
  }
  if (focused) {
    const replacement = Array.from(results.querySelectorAll("a")).find(
      (anchor) => anchor.href === focused.href,
    );
    (replacement || input).focus({ preventScroll: true });
  }
}
input.oninput = render;
dialog.querySelector("button").onclick = () => dialog.close();
trigger.onclick = async () => {
  if (dialog.open) return;
  input.value = "";
  links = [...pageLinks];
  loading = true;
  failed = false;
  render();
  dialog.showModal();
  try {
    const [tasks, events, members] = await Promise.all([
      request("tasks"),
      request("events"),
      viewer ? [] : request("members"),
    ]);
    links = [
      ...pageLinks,
      ...members.map((m) => ({
        name: m.name,
        href: "/member?id=" + m.id,
        type: "Family",
      })),
      ...tasks.map((t) => ({
        name: t.title,
        href: "/today#task-" + t.id,
        type: "Task",
      })),
      ...events.map((e) => ({
        name: e.title,
        href: "/calendar?day=" + e.day + "#event-" + e.id,
        type: e.day,
      })),
    ];
  } catch {
    failed = true;
  }
  loading = false;
  render();
};
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    trigger.click();
  }
});
