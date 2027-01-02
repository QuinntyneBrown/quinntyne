import { request } from "./records.js";
import { invalid } from "./focus.js";
import { notify } from "./feedback.js";
import { chevronRight, element } from "./forms.js";

const today = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Toronto",
}).format(new Date());
const iso = (date) => date.toISOString().slice(0, 10);
function offset(day, n) {
  const date = new Date(day + "T12:00:00Z");
  date.setUTCDate(date.getUTCDate() + n);
  return iso(date);
}
function format(day, opts) {
  return new Date(day + "T12:00:00Z").toLocaleDateString("en-CA", {
    timeZone: "UTC",
    ...opts,
  });
}
export function calendar(content, weekly, readOnly) {
  const card = document.createElement("section");
  card.className = "card stack";
  content.prepend(card);
  card.innerHTML = `<div class="page-header"><h2>${weekly ? "Schedule" : "On the calendar"}</h2>
    <a href="/calendar">${weekly ? "Open calendar" : "Full week →"}</a></div>
    <div class="agenda">Loading…</div>`;
  const agenda = card.querySelector(".agenda");
  const param = new URLSearchParams(location.search).get("day");
  let day =
    weekly &&
    /^\d{4}-\d\d-\d\d$/.test(param) &&
    Number.isFinite(Date.parse(param))
      ? param
      : today;
  let events = [];
  function render() {
    agenda.replaceChildren();
    for (const event of events.filter((e) => e.day === day)) {
      const row = document.createElement(
        weekly && event.kind === "personal" ? "div" : "a",
      );
      row.className = "agenda__event";
      row.id = "event-" + event.id;
      if (event.kind !== "personal")
        row.href = "/" + event.kind + "?event=" + event.id;
      else if (!weekly)
        row.href = "/calendar?day=" + encodeURIComponent(event.day) + "#event-" + event.id;
      const time = document.createElement("time");
      time.textContent = event.time;
      const description = document.createElement("span");
      description.className = "agenda__description";
      const title = document.createElement("strong");
      title.textContent = event.title;
      description.append(title);
      const category = document.createElement("small");
      category.textContent = {
        personal: "Personal",
        "meeting-room": "Meeting room",
        shoot: "Photography",
        family: "Family",
      }[event.kind] || event.kind;
      description.append(category);
      row.append(time, " ", description);
      if (!weekly) row.append(chevronRight(15));
      agenda.append(row);
    }
    if (!agenda.childElementCount) agenda.textContent = "No events scheduled.";
    if (location.hash && document.getElementById(location.hash.slice(1)))
      location.replace(location.hash);
  }
  async function load() {
    try {
      events = await request("events");
      render();
    } catch {
      const retry = document.createElement("button");
      retry.textContent = "Retry";
      retry.onclick = load;
      agenda.replaceChildren("Schedule unavailable. ", retry);
    }
  }
  load();
  if (!weekly) return;
  card.classList.remove("card");
  const dayCard = element("section", "", "card calendar-agenda");
  const dayHeading = element("h2");
  agenda.before(dayCard);
  dayCard.append(dayHeading, agenda);
  card.querySelector(".page-header").outerHTML =
    `<label class="field calendar-date">Selected day<input type="date" class="input"></label>`;
  const heading = document.querySelector("main h1");
  const intro = element("header", "", "calendar-intro");
  const add = element("button", "New event", "btn calendar-add");
  add.type = "button";
  heading.before(intro);
  intro.append(heading, add);
  content.cleanup = () => intro.replaceWith(heading);
  const date = card.querySelector("input");
  const week = document.createElement("div");
  week.className = "card week";
  week.setAttribute("role", "group");
  week.setAttribute("aria-label", "Days of the selected week");
  dayCard.before(week);
  function select(value, initial = false) {
    day = value || today;
    date.value = day;
    dayHeading.textContent = format(day, { weekday: "long" });
    if (!initial && new URLSearchParams(location.search).get("day") !== day)
      history.replaceState(null, "", "/calendar?day=" + day);
    const start = (new Date(day + "T12:00:00Z").getUTCDay() + 6) % 7;
    week.replaceChildren();
    for (let i = 0; i < 7; i++) {
      const key = offset(day, i - start);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "btn btn--ghost";
      const weekday = document.createElement("span");
      weekday.className = "week__weekday";
      weekday.textContent = format(key, { weekday: "short" });
      const number = document.createElement("span");
      number.className = "week__date";
      number.textContent = format(key, { day: "numeric" });
      button.append(weekday, " ", number);
      const monthAndYear = format(key, { month: "long", year: "numeric" });
      button.setAttribute("aria-label", `${button.textContent} ${monthAndYear}`);
      button.setAttribute("aria-pressed", String(day === key));
      button.onclick = () => {
        select(key);
        week.children[i].focus();
      };
      week.append(button);
    }
    render();
  }
  date.onchange = () => select(date.value);
  select(day, true);
  const dialog = document.createElement("dialog");
  dialog.setAttribute("aria-label", "Schedule an event");
  dialog.innerHTML = `<form class="stack">
    <h2>Schedule an event</h2>
    <label class="field">Event<input class="input" name="title" maxlength="300" autofocus></label>
    <label class="field">Time<input class="input" type="time" name="time"></label>
    <div class="field"><label for="event-kind">Type</label><select id="event-kind" class="select" name="kind">
      <option value="personal">Personal</option><option value="meeting-room">Meeting</option><option value="shoot">Shoot</option>
    </select></div>
    <div role="alert"></div>
    <div><button type="button" class="btn">Cancel</button>
    <button type="submit" class="btn btn--primary">Save event</button></div></form>`;
  const members = document.createElement("select");
  members.name = "member";
  members.className = "select";
  members.setAttribute("aria-label", "Family member");
  members.add(new Option("No family member", ""));
  dialog.querySelector("[role=alert]").before(members);
  request("members")
    .then((rows) => {
      for (const row of rows) members.add(new Option(row.name, row.id));
    })
    .catch(() => {
      members.disabled = true;
    });
  card.append(dialog);
  add.onclick = () => dialog.showModal();
  add.disabled = readOnly;
  dialog.querySelector("button").onclick = () => dialog.close();
  const error = dialog.querySelector("[role=alert]");
  dialog.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    if (!data.title.trim()) {
      invalid(
        e.target.elements.namedItem("title"),
        error,
        "Enter a value for event.",
      );
      return;
    }
    if (!data.time) {
      invalid(
        e.target.elements.namedItem("time"),
        error,
        "Enter a valid time.",
      );
      return;
    }
    e.submitter.disabled = true;
    try {
      const saved = await request("events", "POST", { ...data, day });
      dialog.close();
      e.target.reset();
      error.textContent = "";
      await load();
      notify("Event saved", "success", {
        label: "View event",
        href: "/calendar?day=" + day + "#event-" + saved.id,
      });
    } catch {
      error.textContent = "Could not save. Try again.";
      e.submitter.textContent = "Try again";
    } finally {
      e.submitter.disabled = false;
    }
  };
}
