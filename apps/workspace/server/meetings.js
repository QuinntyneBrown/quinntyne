import { store } from "./store.js";
import { fields } from "./studio.js";
import { answer } from "./bots.js";
import { occurs } from "./jobs.js";

function nextDate(row) {
  const date = new Date(row.day + "T12:00:00Z");
  do {
    date.setUTCDate(date.getUTCDate() + 1);
    row.day = date.toISOString().slice(0, 10);
  } while (!occurs(row, row.day));
}

export async function meetings(db, method, path, data, send, res) {
  const records = store(db, "meetings");
  const allBots = (await store(db, "bots").all()).filter((b) => !b.paused);
  const invalid = () => res.writeHead(400).end();
  if (path === "/api/meetings" && method === "GET")
    return send(
      (await records.all()).sort((a, b) =>
        (a.day + a.time).localeCompare(b.day + b.time),
      ),
    );
  if (method !== "POST" || !data) return invalid();
  if (path === "/api/meetings") {
    const row = fields(data, ["name", "agenda", "day", "time", "repeat"]);
    if (
      !row ||
      !["Once", "Daily", "Weekly", "Monthly"].includes(row.repeat) ||
      !Array.isArray(data.participants)
    )
      return invalid();
    const date = new Date(row.day + "T12:00:00Z");
    if (
      !Number.isFinite(date.valueOf()) ||
      date.toISOString().slice(0, 10) !== row.day ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(row.time)
    )
      return invalid();
    if (
      (await records.all()).some(
        (m) => m.name.toLowerCase() === row.name.toLowerCase(),
      )
    )
      return res.writeHead(409).end();
    const participants = allBots
      .filter((b) => data.participants.includes(b.id))
      .map((b) => b.id);
    if (participants.length < 2) return invalid();
    return send(
      await records.add({
        ...row,
        participants,
        start: row.day,
        notes: [],
        minutes: [],
        discussion: [],
        status: "scheduled",
      }),
    );
  }
  const match = path.match(/^\/api\/meetings\/(\d+)\/(start|note|end)$/);
  if (!match) return invalid();
  const row = await records.get(match[1]);
  if (!row) return invalid();
  const ready = allBots.filter((b) => row.participants.includes(b.id));
  switch (match[2]) {
    case "start":
      if (row.status !== "scheduled" || ready.length < 2) return invalid();
      row.status = "live";
      row.notes = [];
      row.discussion = ready.map(
        (bot) => bot.name + " · " + answer(bot, row.agenda),
      );
      break;
    case "note":
      if (
        row.status !== "live" ||
        !fields(data, ["note"]) ||
        data.note.length > 300
      )
        return invalid();
      row.notes.push(data.note);
      row.discussion.push(
        "Owner · " + data.note,
        ...ready.map((bot) => bot.name + " · " + answer(bot, data.note)),
      );
      break;
    case "end":
      if (row.status !== "live") return invalid();
      row.minutes.unshift({
        day: row.day,
        notes: row.notes,
        discussion: row.discussion,
      });
      row.status = row.repeat === "Once" ? "minutes" : "scheduled";
      if (row.status === "scheduled") nextDate(row);
      break;
  }
  return send(await records.save(row));
}
