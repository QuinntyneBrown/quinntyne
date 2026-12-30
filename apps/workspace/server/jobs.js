import { maxRunning } from "./output.js";
export { maxRunning };
import { store } from "./store.js";
import { log } from "./audit.js";
import { answer } from "./bots.js";
import { protect } from "./private.js";
import { fields, assignment } from "./studio.js";
const zone = { timeZone: "America/Toronto" };
export const localDate = (now) => now.toLocaleDateString("en-CA", zone);
const time = (now) =>
  now.toLocaleTimeString("en-GB", {
    ...zone,
    hour: "2-digit",
    minute: "2-digit",
  });
export function occurs(schedule, day) {
  const start = schedule.start || day;
  if (day < start) return false;
  if (schedule.repeat === "Weekly")
    return new Date(start).getUTCDay() === new Date(day).getUTCDay();
  if (schedule.repeat === "Monthly") return start.slice(-2) === day.slice(-2);
  return schedule.repeat === "Daily" || day === start;
}
function enqueue(db, item, now) {
  return store(db, "jobs").add({
    bot: item.bot,
    purpose: item.purpose,
    status: "queued",
    created: now.valueOf(),
  });
}
export function tick(db, now = new Date()) {
  const schedules = store(db, "schedules"),
    jobs = store(db, "jobs");
  const available = (id) => {
    const bot = store(db, "bots").get(id);
    return bot && !bot.paused ? bot : null;
  };
  const day = localDate(now);
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const s of schedules.all()) {
      if (
        s.paused ||
        s.last === day ||
        s.time !== time(now) ||
        !occurs(s, day) ||
        !available(s.bot)
      )
        continue;
      schedules.save({ ...s, last: day });
      enqueue(db, s, now);
      log(db, "Scheduled job queued");
    }
    const pending = jobs.all().reverse();
    let capacity =
      maxRunning - pending.filter((j) => j.status === "running").length;
    for (const j of pending) {
      if (
        j.token ||
        !["queued", "running"].includes(j.status) ||
        now - j.created < 2000
      )
        continue;
      const bot = available(j.bot);
      if (!bot) continue;
      if (j.status === "queued") {
        if (capacity <= 0) continue;
        capacity--;
        jobs.save({ ...j, status: "running" });
        log(db, "Started job");
      } else if (
        j.purpose.startsWith("Search: ") &&
        bot.Capabilities === "Local search only" &&
        bot.Limits === "Only explicitly attached references"
      ) {
        const result = answer(bot, j.purpose.slice(8));
        jobs.save({ ...j, status: "completed", result });
        log(db, "Completed local search");
      } else {
        store(db, "review").add({
          job: j.id,
          title: j.purpose,
          status: "pending",
          author: bot.name,
        });
        jobs.save({ ...j, status: "review" });
        log(db, "Blocked automation pending approval");
      }
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
export function work(db, method, path, data, send, res) {
  const [, , kind, id, action] = path.split("/");
  const records = store(db, kind);
  const reject = () => res.writeHead(400).end();
  if (method === "GET" && !id) return send(records.all());
  if (method !== "POST" || !data) return reject();
  if (!id && kind === "schedules") {
    const bot = store(db, "bots").get(data.bot);
    if (
      !bot ||
      bot.paused ||
      !fields(data, ["purpose", "time", "repeat"]) ||
      !["Daily", "Weekly", "Monthly"].includes(data.repeat) ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(data.time)
    )
      return reject();
    return send(
      records.add({
        purpose: data.purpose,
        time: data.time,
        repeat: data.repeat,
        bot: bot.id,
        start: localDate(new Date()),
        paused: false,
      }),
    );
  }
  const item = records.get(id);
  if (!item) return reject();
  if (
    kind === "review" &&
    item.status === "pending" &&
    ["approve", "decline"].includes(action)
  ) {
    if (action === "approve" && data.confirm !== true) return reject();
    item.status = action === "approve" ? "approved" : "declined";
    if (item.assignment) {
      const row = assignment(db, item.assignment);
      if (!row?.messages[item.index]?.queued) return reject();
      row.messages[item.index].decision = item.status;
      db.prepare(
        "UPDATE assignments SET body=?,revision=revision+1 WHERE id=?",
      ).run(protect(db, "studio", JSON.stringify(row)), row.id);
    }
    if (item.job) {
      const jobs = store(db, "jobs"),
        job = jobs.get(item.job);
      if (job)
        jobs.save({
          ...job,
          status: "completed",
          result: item.status + " · Decision recorded only",
        });
    }
    return send(records.save(item));
  }
  if (kind === "schedules" && action === "toggle")
    return send(records.save({ ...item, paused: !item.paused }));
  if (
    kind === "jobs" &&
    action === "cancel" &&
    ["queued", "running"].includes(item.status)
  )
    return send(records.save({ ...item, status: "cancelled" }));
  if (
    action === "run" &&
    ((kind === "schedules" && !item.paused) ||
      (kind === "jobs" &&
        ["completed", "cancelled", "failed"].includes(item.status)))
  ) {
    const bot = store(db, "bots").get(item.bot);
    if (!bot || bot.paused) return reject();
    return send(enqueue(db, item, new Date()));
  }
  return reject();
}
