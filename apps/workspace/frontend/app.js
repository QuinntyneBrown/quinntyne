import { notify } from "./feedback.js";
import { groups, title } from "./pages.js";

let current = location.pathname.slice(1);
const $ = (selector) => document.querySelector(selector);
const access = JSON.parse(document.body.dataset.access);
if (access.remote) {
  const logout = document.createElement("form");
  logout.action = "/logout";
  logout.method = "post";
  logout.innerHTML = '<button class="btn">Sign out</button>';
  $("header").append(logout);
}
if (access.readOnly) {
  const status = document.createElement("p");
  status.innerHTML =
    'Read only · Only the workspace owner can change these records. <a href="/access">Check access</a>';
  $("h1").after(status);
}
document.title = title(current) + " · Quinntyne Life OS";
$("h1").textContent = title(current);
const nav = document.createElement("nav");
nav.className = "sidebar";
nav.innerHTML =
  '<div class="sidebar__brand"><svg viewBox="0 0 64 64" width="32" height="32"  aria-hidden="true"><path fill="currentColor" d="M56.3 42.3A29 29 0 1 0 42.3 56.3L31 45A15 15 0 1 1 45 31Z"/><path fill="#E44724" d="M30 30H40L62 52V62H52L30 40Z"/></svg> Quinntyne</div>';
for (const [group, routes] of Object.entries(groups)) {
  const heading = document.createElement("div");
  heading.className = "sidebar__group";
  heading.textContent = group;
  nav.append(heading);
  for (const route of routes) {
    if (access.viewer && !["today", "calendar"].includes(route)) continue;
    const link = document.createElement("a");
    link.className = "nav-link";
    link.href = "/" + route;
    link.textContent = title(route);
    if (current === route) link.setAttribute("aria-current", "page");
    nav.append(link);
  }
}
const drawer = $("#drawer");
const desktop = matchMedia("(min-width:62rem)");
const todayDesktop = matchMedia("(width > 850px)");
const destinations = !access.viewer && todayChrome(
  nav.firstElementChild, $("aside"), $(".topbar"), $("#menu"),
);
function placeNavigation() {
  drawer.close();
  const compact = current === "today" && destinations;
  document.body.toggleAttribute("data-today-chrome", Boolean(compact));
  let parent = drawer;
  if (compact && todayDesktop.matches) parent = destinations;
  if (!compact && desktop.matches) parent = $("aside");
  if (destinations && parent !== destinations) destinations.open = false;
  parent.append(nav);
  if (!compact && desktop.matches)
    nav.querySelector("[aria-current]").scrollIntoView({ block: "nearest" });
}
placeNavigation();
desktop.onchange = placeNavigation;
todayDesktop.onchange = placeNavigation;
$("#menu").onclick = () => drawer.showModal();
$("#drawer button").onclick = () => drawer.close();

function theme(value) {
  document.documentElement.dataset.theme = value;
  $("#theme").textContent = value === "dark" ? "Light theme" : "Dark theme";
}
theme(
  localStorage.theme ||
    (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"),
);
$("#theme").onclick = () => {
  theme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  localStorage.theme = document.documentElement.dataset.theme;
  notify("Theme changed", "info", { label: "Open workspace", href: "/today" });
};
document.addEventListener("keydown", (event) => {
  if (
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    event.target.closest("input,textarea,select,[contenteditable]")
  )
    return;
  if (event.key.toLowerCase() === "t") $("#theme").click();
});

import { taskList } from "./records.js";
import { calendar } from "./calendar.js";
import "./search.js";
import { family } from "./family.js";
import { life } from "./life.js";
import { studio } from "./studio.js";
import { business } from "./business.js";
import { activity } from "./activity.js";
import { settings, health } from "./settings.js";
import { repositories } from "./repositories.js";
import { issues } from "./issues.js";
import { library, reference } from "./library.js";
import { photography } from "./photos.js";
import { websites } from "./sites.js";
import { bots } from "./bots.js";
import { work } from "./jobs.js";
import { meetings } from "./meetings.js";
import { dashboard, todayChrome } from "./today.js";
import { offline } from "./connection.js";
function display(content) {
  if (current === "today" && !access.viewer) {
    dashboard(content, access.readOnly);
    return;
  }
  if (current === "today") taskList(content, access.readOnly);
  if (["today", "calendar"].includes(current))
    calendar(content, current === "calendar", access.readOnly);
  if (["family", "member"].includes(current))
    family(content, current === "member");
  if (current === "life-records") life(content);
  if (
    ["studio", "shoot", "clients", "estimates", "rights", "delivery"].includes(
      current,
    )
  )
    studio(content, current);
  if (current === "business") business(content);
  if (current === "activity") activity(content);
  if (current === "health") health(content);
  if (current === "settings") settings(content);
  if (["repositories", "project"].includes(current))
    repositories(content, current === "project");
  if (current === "issues") issues(content);
  if (["documents", "videos"].includes(current)) library(content, current);
  if (current === "chat") reference(content);
  if (["photography", "collection", "photograph"].includes(current))
    photography(content, current);
  if (
    [
      "sites",
      "new-site",
      "page-editor",
      "preview",
      "release",
      "history",
    ].includes(current)
  )
    websites(content, current);
  if (["bots", "bot-profile", "new-bot", "chat"].includes(current))
    bots(content, current);
  if (["automations", "work-queue", "review"].includes(current))
    work(content, current);
  if (["meetings", "meeting-room", "schedule"].includes(current))
    meetings(content, current);
}
display($("#content"));
function switchPage() {
  current = location.pathname.slice(1);
  const heading = title(current);
  document.title = heading + " · Quinntyne Life OS";
  $("h1").textContent = heading;
  for (const a of nav.querySelectorAll("a")) {
    if (a.pathname === location.pathname)
      a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  placeNavigation();
  document.onkeydown = null;
  const old = $("#content");
  old.cleanup?.();
  for (const panel of old.querySelectorAll("section")) panel.cleanup?.();
  const content = document.createElement("div");
  content.id = "content";
  old.replaceWith(content);
  if (offline()) content.textContent = "Reconnect to load " + heading + ".";
  else display(content);
  $("main").focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
nav.addEventListener("click", (event) => {
  const anchor = event.target.closest("a");
  if (
    !anchor ||
    event.button ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    event.metaKey
  )
    return;
  event.preventDefault();
  history.pushState({}, "", anchor.href);
  switchPage();
});
window.addEventListener("popstate", () => {
  if (current !== location.pathname.slice(1)) switchPage();
});
