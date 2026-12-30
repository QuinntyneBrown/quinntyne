import { button, element, panel, link } from "./forms.js";
import { paged } from "./forms.js";
import { request } from "./records.js";
import { notify } from "./feedback.js";

export function meetings(content, page) {
  let view = "Agenda";
  panel(content, async (card, reload) => {
    const [rows, bots, { readOnly }] = await Promise.all([
      request("meetings"),
      request("bots"),
      request("access"),
    ]);
    const active = bots.filter((b) => !b.paused);
    const error = element("p");
    error.setAttribute("role", "alert");
    card.replaceChildren();
    if (page === "schedule") {
      const values = {};
      for (const [name, label, type, initial] of [
        ["name", "Series name", "text", ""],
        ["agenda", "Agenda", "text", ""],
        [
          "day",
          "Date",
          "date",
          new Date().toLocaleDateString("en-CA", {
            timeZone: "America/Toronto",
          }),
        ],
        ["time", "Toronto time", "time", "09:00"],
      ]) {
        const input = element("input", "", "input");
        input.type = type;
        input.value = initial;
        input.disabled = readOnly;
        const field = element("label", label, "field");
        field.append(input);
        card.append(field);
        values[name] = input;
      }
      const repeat = element("select", "", "select");
      repeat.setAttribute("aria-label", "Repeat");
      repeat.disabled = readOnly;
      for (const name of ["Weekly", "Once", "Daily", "Monthly"])
        repeat.add(new Option(name, name));
      card.append(repeat);
      const participants = new Set();
      for (const bot of active) {
        const field = element("label", bot.name, "task");
        const box = element("input");
        box.type = "checkbox";
        box.disabled = readOnly;
        box.onchange = () =>
          box.checked ? participants.add(bot.id) : participants.delete(bot.id);
        field.prepend(box);
        card.append(field);
      }
      const save = button("Save meeting", async () => {
        const data = Object.fromEntries(
          Object.entries(values).map(([k, v]) => [k, v.value.trim()]),
        );
        if (Object.values(data).some((v) => !v)) {
          error.textContent = "Complete all meeting fields.";
          return;
        }
        if (
          rows.some((r) => r.name.toLowerCase() === data.name.toLowerCase())
        ) {
          error.textContent = "Choose a different series name.";
          return;
        }
        if (participants.size < 2) {
          error.textContent = "Choose at least two active bots.";
          return;
        }
        try {
          await request("meetings", "POST", {
            ...data,
            participants: [...participants],
            repeat: repeat.value,
          });
          location.href = "/meetings?created=1";
        } catch {
          error.textContent =
            "Could not save meeting. Check active participants.";
        }
      });
      save.disabled = readOnly;
      card.append(error, save, link("Manage bots", "/bots"));
      return;
    }
    const params = new URLSearchParams(location.search);
    if (page === "meetings" || !rows.length) {
      if (params.has("created")) notify("Meeting saved", "success");
      card.append(link("New meeting", "/schedule"));
      if (!rows.length) card.append("No scheduled meetings.");
      paged(card, rows, (row, card) => {
        const block = element("article", "", "card stack");
        block.append(
          element("h2", row.name),
          row.day + " · " + row.time + " · " + row.repeat + " · " + row.status,
          link("Open meeting room", "/meeting-room?id=" + row.id),
        );
        card.append(block);
      });
      return;
    }
    const row = rows.find((r) => String(r.id) === params.get("id")) || rows[0];
    const ready = active.filter((b) => row.participants.includes(b.id));
    const tabs = element("div", "", "actions");
    const body = element("div", "", "stack");
    card.append(
      link("All meetings", "/meetings"),
      element("h2", row.name),
      row.status,
      tabs,
      body,
      error,
    );
    async function change(action, data, next, message) {
      try {
        await request("meetings/" + row.id + "/" + action, "POST", data);
        view = next;
        await reload();
        if (message) notify(message, "success");
      } catch {
        error.textContent =
          "Could not update meeting. Check participant availability.";
      }
    }
    function show(name) {
      view = name;
      body.replaceChildren();
      if (name === "Agenda") {
        body.append(
          element("p", row.agenda),
          ready.map((b) => b.name).join(", "),
        );
        if (ready.length < 2)
          body.append("Two active bots are required to start.");
        if (row.status === "scheduled" && !readOnly && ready.length >= 2)
          body.append(
            button("Start now", () => change("start", {}, "Discussion")),
          );
      }
      if (name === "Discussion") {
        for (const statement of row.discussion)
          body.append(element("p", statement));
        if (row.status === "live" && !readOnly) {
          const note = element("input", "", "input");
          note.maxLength = 300;
          note.setAttribute("aria-label", "Note");
          note.placeholder = "Note";
          body.append(
            note,
            button("Record note", () =>
              change(
                "note",
                { note: note.value },
                "Discussion",
                "Note recorded",
              ),
            ),
            button("End and save minutes", () =>
              change("end", {}, "Minutes", "Minutes saved"),
            ),
          );
        }
      }
      if (name === "Minutes") {
        for (const m of row.minutes) {
          body.append(element("h2", m.day));
          for (const line of m.discussion) body.append(element("p", line));
          for (const title of m.notes) {
            body.append(element("strong", title));
            if (!readOnly)
              body.append(
                button("Add to personal", async (e) => {
                  const target = e.currentTarget;
                  target.disabled = true;
                  try {
                    await request("tasks", "POST", { title });
                    notify("Added to personal", "success");
                  } catch {
                    target.disabled = false;
                    error.textContent = "Try again.";
                  }
                }),
              );
          }
        }
        if (!row.minutes.length) body.append("No saved minutes yet.");
      }
    }
    for (const name of ["Agenda", "Discussion", "Minutes"])
      tabs.append(button(name, () => show(name)));
    show(view);
  });
}
