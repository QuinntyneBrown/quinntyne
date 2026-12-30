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

async function enqueue(db, item, now) {
  return store(db, "jobs").add({
    bot: item.bot,
    purpose: item.purpose,
    status: "queued",
    created: now.valueOf(),
  });
}

export async function tick(db, now = new Date()) {
  const day = localDate(now);
  await db.transaction(async (tx) => {
    const schedules = store(tx, "schedules");
    const jobs = store(tx, "jobs");
    const botsStore = store(tx, "bots");
    const available = async (id) => {
      const bot = await botsStore.get(id);
      return bot && !bot.paused ? bot : null;
    };
    for (const s of await schedules.all()) {
      if (
        s.paused ||
        s.last === day ||
        s.time !== time(now) ||
        !occurs(s, day) ||
        !(await available(s.bot))
      )
        continue;
      await schedules.save({ ...s, last: day });
      await enqueue(tx, s, now);
      await log(tx, "Scheduled job queued");
    }
    const pending = (await jobs.all()).reverse();
    let capacity =
      maxRunning - pending.filter((j) => j.status === "running").length;
    for (const j of pending) {
      if (
        j.token ||
        !["queued", "running"].includes(j.status) ||
        now - j.created < 2000
      )
        continue;
      const bot = await available(j.bot);
      if (!bot) continue;
      if (j.status === "queued") {
        if (capacity <= 0) continue;
        capacity--;
        await jobs.save({ ...j, status: "running" });
        await log(tx, "Started job");
      } else if (
        j.purpose.startsWith("Search: ") &&
        bot.Capabilities === "Local search only" &&
        bot.Limits === "Only explicitly attached references"
      ) {
        const result = answer(bot, j.purpose.slice(8));
        await jobs.save({ ...j, status: "completed", result });
        await log(tx, "Completed local search");
      } else {
        await store(tx, "review").add({
          job: j.id,
          title: j.purpose,
          status: "pending",
          author: bot.name,
        });
        await jobs.save({ ...j, status: "review" });
        await log(tx, "Blocked automation pending approval");
      }
    }
  });
}

export async function work(db, method, path, data, send, res) {
  const [, , kind, id, action] = path.split("/");
  const records = store(db, kind);
  const reject = () => res.writeHead(400).end();
  if (method === "GET" && !id) return send(await records.all());
  if (method !== "POST" || !data) return reject();
  if (!id && kind === "schedules") {
    const bot = await store(db, "bots").get(data.bot);
    if (
      !bot ||
      bot.paused ||
      !fields(data, ["purpose", "time", "repeat"]) ||
      !["Daily", "Weekly", "Monthly"].includes(data.repeat) ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(data.time)
    )
      return reject();
    return send(
      await records.add({
        purpose: data.purpose,
        time: data.time,
        repeat: data.repeat,
        bot: bot.id,
        start: localDate(new Date()),
        paused: false,
      }),
    );
  }
  const item = await records.get(id);
  if (!item) return reject();
  if (
    kind === "review" &&
    item.status === "pending" &&
    ["approve", "decline"].includes(action)
  ) {
    if (action === "approve" && data.confirm !== true) return reject();
    item.status = action === "approve" ? "approved" : "declined";
    if (item.assignment) {
      const row = await assignment(db, item.assignment);
      if (!row?.messages[item.index]?.queued) return reject();
      row.messages[item.index].decision = item.status;
      await db.query(
        "UPDATE assignments SET body = $1, revision = revision + 1 WHERE id = $2",
        [await protect(db, "studio", JSON.stringify(row)), row.id],
      );
    }
    if (item.job) {
      const jobs = store(db, "jobs");
      const job = await jobs.get(item.job);
      if (job)
        await jobs.save({
          ...job,
          status: "completed",
          result: item.status + " · Decision recorded only",
        });
    }
    return send(await records.save(item));
  }
  if (kind === "schedules" && action === "toggle")
    return send(await records.save({ ...item, paused: !item.paused }));
  if (
    kind === "jobs" &&
    action === "cancel" &&
    ["queued", "running"].includes(item.status)
  )
    return send(await records.save({ ...item, status: "cancelled" }));
  if (
    action === "run" &&
    ((kind === "schedules" && !item.paused) ||
      (kind === "jobs" &&
        ["completed", "cancelled", "failed"].includes(item.status)))
  ) {
    const bot = await store(db, "bots").get(item.bot);
    if (!bot || bot.paused) return reject();
    return send(await enqueue(db, item, new Date()));
  }
  return reject();
}
