import { chevronRight, panel, element, link } from "./forms.js";
import { request, taskList } from "./records.js";
import { calendar } from "./calendar.js";
import { image } from "./photos.js";

const iconPaths = {
  personal: "M3 10l9-7 9 7v10H3z M9 20v-7h6v7",
  repositories: "M3 6v13h18V7H11L8 4H3z M8 11v5m0 0 3-2m-3 2-3-2",
  photography: "M3 7h4l2-3h6l2 3h4v13H3z M15.5 13.5a3.5 3.5 0 1 0-7 0 3.5 3.5 0 1 0 7 0",
  chat: "M3 4h14v11H8l-5 4z M8 15v4h9l4 2V9h-4",
  bots: "M5 8h14v12H5z M12 8V4m0 0h-2 M9 13h.01m6 0h.01 M2 12v4m20-4v4",
  meetings: "M4 5h16v15H4z M4 10h16m-4-7v4M8 3v4m0 8h8",
  sites: "M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0 M3 12h18 M12 3c6 6 6 12 0 18-6-6-6-12 0-18",
  review: "M3 12l3-7h12l3 7v7H3z M3 12h5l2 3h4l2-3h5",
  activity: "M3 7l9-4 9 4-9 4z M3 12l9 4 9-4 M3 17l9 4 9-4",
  documents: "M5 3h9l5 5v13H5z M14 3v6h5 M8 13h8m-8 4h8",
  settings: "M3 7h4m4 0h10M3 17h11m4 0h3 M11 7a2 2 0 1 0-4 0 2 2 0 1 0 4 0 M18 17a2 2 0 1 0-4 0 2 2 0 1 0 4 0",
  aperture: "M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0 M14.31 8l5.74 9.94M9.69 8h11.48M7.38 12l5.74-9.94M9.69 16 3.95 6.06M14.31 16H2.83M16.62 12l-5.74 9.94",
};

function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "17");
  svg.setAttribute("height", "17");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(svg.namespaceURI, "path");
  path.setAttribute("d", iconPaths[name]);
  svg.append(path);
  return svg;
}

function shortcut(label, route, name = route) {
  const anchor = link(label, "/" + route);
  anchor.prepend(icon(name));
  return anchor;
}

export function todayChrome(brand, aside, header, menu) {
  const rail = element("nav", "", "today-rail");
  rail.setAttribute("aria-label", "Workspace shortcuts");
  const home = link("", "/today");
  home.className = "today-brand";
  home.append(...brand.cloneNode(true).childNodes);
  rail.append(home);
  const personal = shortcut("Personal", "today", "personal");
  personal.setAttribute("aria-current", "page");
  rail.append(
    personal,
    shortcut("Repositories", "repositories"),
    shortcut("Photography", "photography"),
    shortcut("Chat", "chat"),
    element("p", "Workspace"),
    shortcut("Bots", "bots"),
    shortcut("Meetings", "meetings"),
    shortcut("Sites", "sites"),
    element("p", "Manage"),
    shortcut("Approvals", "review"),
    shortcut("Activity", "activity"),
    shortcut("Library", "documents"),
  );
  const destinations = element("details", "", "today-destinations");
  destinations.append(element("summary", "All pages"));
  const profile = link("Local workspace", "/settings");
  profile.className = "today-profile";
  const avatar = element("span", "", "today-avatar");
  const identity = element("span");
  profile.replaceChildren(avatar, identity);
  identity.append(element("strong"), element("small", "Local workspace"));
  rail.append(destinations, shortcut("Settings", "settings"), profile);
  aside.prepend(rail);
  const crumb = element("div", "", "today-breadcrumb");
  crumb.append(link("Personal", "/today"), element("span", "›"), element("span", "Today"));
  crumb.children[1].setAttribute("aria-hidden", "true");
  menu.after(crumb);
  const inbox = shortcut("", "review");
  inbox.className = "today-inbox";
  inbox.setAttribute("aria-label", "Review approvals");
  header.append(inbox);
  return destinations;
}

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
  const weekday = now.toLocaleDateString("en-CA", { ...zone, weekday: "long" });
  const date = now.toLocaleDateString("en-US", {
    ...zone, month: "long", day: "numeric", year: "numeric",
  });
  const day = element("p", weekday + " / " + date, "date");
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
      if (content.isConnected) {
        heading.textContent = greeting + ", " + settings.name + ".";
        document.querySelector(".today-avatar").textContent = settings.name
          .trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("");
        document.querySelector(".today-profile strong").textContent = settings.name;
      }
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
    const chat = shortcut("", "chat");
    chat.setAttribute("aria-label", "Chat with Shutter");
    chat.className = "today-feature__chat";
    const owner = element("div", "", "today-feature__owner");
    const badge = element("span", "", "today-avatar");
    badge.append(icon("aperture"));
    owner.append(badge, element("b", "Shutter"), chat);
    const cover = image(photo);
    cover.alt = photo.description || "";
    const count = photos.filter((entry) => entry.collection === photo.collection).length;
    const summary = element("p", count + (count === 1 ? " photograph" : " photographs"));
    card.classList.add("today-feature");
    open.className = "today-feature__title";
    card.replaceChildren(cover, owner, element("div", "", "today-feature__caption"));
    card.lastElementChild.append(label, open, summary);
  });
  panel(side, async (card) => {
    const items = (await request("review")).filter(
      (item) => item.status === "pending",
    );
    if (content.isConnected) {
      document.querySelector('.today-rail a[href="/review"]')
        .toggleAttribute("data-pending", items.length > 0);
    }
    const header = element("div", "", "page-header");
    header.append(element("h2", "Needs your attention"), link("Review →", "/review"));
    card.replaceChildren(header);
    const list = element("div", "", "today-approvals");
    for (const item of items.slice(0, 3)) {
      const row = shortcut("", "review");
      const title = element("span");
      title.append(element("b", item.title), element("small", "Approval requested"));
      row.append(title, chevronRight(16));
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
