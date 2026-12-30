import { panel, element, link } from "./forms.js";
import { request, taskList } from "./records.js";
import { calendar } from "./calendar.js";
import { image } from "./photos.js";

export function dashboard(content, readOnly) {
  content.className = "dashboard";
  const planning = element("div", "", "stack");
  const side = element("div", "", "stack");
  content.append(planning, side);
  const intro = element("div", "", "today-intro");
  taskList(planning, readOnly, intro);
  calendar(planning, false, readOnly);
  const zone = { timeZone: "America/Toronto" };
  const now = new Date();
  const hour = Number(
    now.toLocaleTimeString("en-GB", { ...zone, hour: "2-digit" }),
  );
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const day = element(
    "p",
    now.toLocaleDateString("en-CA", { ...zone, dateStyle: "full" }),
    "date",
  );
  const heading = document.querySelector("h1");
  const headingCopy = element("div");
  const tabs = element("nav", "", "today-tabs");
  tabs.setAttribute("aria-label", "Personal");
  for (const [label, route] of [
    ["Today", "/today"],
    ["Calendar", "/calendar"],
    ["Family", "/family"],
    ["Business", "/business"],
    ["Life records", "/life-records"],
  ]) {
    const anchor = link(label, route);
    if (route === "/today") anchor.setAttribute("aria-current", "page");
    tabs.append(anchor);
  }
  heading.before(intro, tabs);
  headingCopy.append(day, heading);
  intro.prepend(headingCopy);
  content.cleanup = () => {
    intro.before(heading);
    intro.remove();
    tabs.remove();
  };
  request("preferences")
    .then((settings) => {
      if (content.isConnected)
        heading.textContent = greeting + ", " + settings.name + ".";
    })
    .catch(() => {});
  panel(side, async (card) => {
    const photos = await request("photos");
    const photo = photos.at(-1);
    const label = element("h2", "Collection of the day");
    card.replaceChildren(label);
    if (!photo) {
      card.append(link("Add photographs", "/photography"));
      return;
    }
    const open = link(
      photo.collection,
      "/collection?collection=" + encodeURIComponent(photo.collection),
    );
    const chat = link("Shutter", "/chat");
    chat.setAttribute("aria-label", "Chat with Shutter");
    chat.className = "today-feature__chat";
    const cover = image(photo);
    cover.alt = photo.description || "";
    card.classList.add("today-feature");
    open.className = "today-feature__title";
    card.replaceChildren(cover, chat, element("div", "", "today-feature__caption"));
    card.lastElementChild.append(label, open);
  });
  panel(side, async (card) => {
    const items = (await request("review")).filter(
      (item) => item.status === "pending",
    );
    const header = element("div", "", "page-header");
    header.append(element("h2", "Needs your attention"), link("Review →", "/review"));
    card.replaceChildren(header);
    const list = element("div", "", "today-approvals");
    for (const item of items.slice(0, 3)) {
      const row = link(item.title, "/review");
      row.append(element("small", "Approval requested"));
      list.append(row);
    }
    if (!items.length) list.textContent = "Everything is reviewed.";
    card.append(list);
  });
  panel(side, async (card) => {
    const { services } = await request("health");
    const health = link("Local services", "/health");
    health.append(element("small", "View health ↗"));
    health.title = "Local database · " + services["Local database"];
    card.classList.add("today-health");
    card.replaceChildren(health);
  });
}
