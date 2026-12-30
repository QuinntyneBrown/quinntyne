import { store } from "./store.js";
import { fields } from "./studio.js";
import { reveal } from "./private.js";

export function answer(bot, question, context = []) {
  const words = new Set(
    question.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || [],
  );
  const matches = [];
  for (const [label, content] of [
    ...context,
    ["Purpose", bot.Purpose],
    ["Goals", bot.Goals],
    ["Memories", bot.Memories],
  ]) {
    for (const sentence of (content || "").split(/(?<=[.!?])\s+|\n/)) {
      const tokens = new Set(
        sentence.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || [],
      );
      const score = [...words].filter((w) => tokens.has(w)).length;
      if (score)
        matches.push({ score, text: label + " · " + sentence.slice(0, 900) });
    }
  }
  return (
    matches
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((m) => m.text)
      .join("\n") ||
    "No matching passage. Attach a reference or try a more specific keyword."
  );
}

async function references(db, refs) {
  if (!Array.isArray(refs) || refs.length > 24) return null;
  const items = [];
  for (const ref of refs) {
    if (!Number.isInteger(ref?.id)) return null;
    if (ref.kind === "photos") {
      const photo = await db.one(
        "SELECT name, description FROM photos WHERE id = $1",
        [ref.id],
      );
      if (!photo) return null;
      items.push([photo.name, photo.description]);
    } else if (["documents", "videos"].includes(ref.kind)) {
      const row = await db.one(
        "SELECT body FROM library WHERE kind = $1 AND id = $2",
        [ref.kind, ref.id],
      );
      if (!row) return null;
      const item = JSON.parse(await reveal(db, ref.kind, row.body));
      items.push([item.title, item.title + "\n" + item.text]);
    } else return null;
  }
  return items;
}

export async function bots(db, method, path, data, send, res) {
  const records = store(db, "bots");
  const messages = store(db, "messages");
  const fail = (code = 400) => res.writeHead(code).end();
  if (method === "GET" && path === "/api/bots")
    return send(await records.all());
  if (method === "POST" && path === "/api/bots") {
    if (!fields(data, ["name", "purpose"]) || data.name.length > 100)
      return fail();
    const name = data.name.trim();
    const allBots = await records.all();
    if (allBots.some((b) => b.name.toLowerCase() === name.toLowerCase()))
      return fail(409);
    return send(
      await records.add({
        name,
        Purpose: data.purpose.trim(),
        paused: false,
        Limits: "Only explicitly attached references",
        Capabilities: "Local search only",
      }),
    );
  }
  const match = path.match(/^\/api\/bots\/(\d+)\/(profile|pause|delete|chat)$/);
  if (!match) return fail(404);
  const bot = await records.get(match[1]);
  if (!bot) return fail(404);
  if (method === "GET" && match[2] === "chat")
    return send(
      (await messages.all())
        .filter((m) => m.bot === bot.id)
        .reverse(),
    );
  if (method !== "POST" || !data) return fail();
  switch (match[2]) {
    case "profile":
      if (
        ![
          "Purpose",
          "Goals",
          "Limits",
          "Memories",
          "Watchlist",
          "Capabilities",
        ].includes(data.key) ||
        !fields(data, ["value"])
      )
        return fail();
      bot[data.key] = data.value.trim();
      break;
    case "pause":
      if (typeof data.paused !== "boolean") return fail();
      bot.paused = data.paused;
      break;
    case "delete":
      if (data.name !== bot.name || data.confirm !== true) return fail();
      for (const kind of ["jobs", "schedules"]) {
        const collection = store(db, kind);
        const items = (await collection.all()).filter((i) => i.bot === bot.id);
        for (const item of items) {
          if (kind === "schedules") await collection.remove(item.id);
          else if (["queued", "running"].includes(item.status))
            await collection.save({ ...item, status: "cancelled" });
        }
      }
      return send(await records.remove(bot.id));
    case "chat": {
      if (bot.paused) return fail(403);
      if (!fields(data, ["message"])) return fail();
      const context = await references(db, data.refs || []);
      if (!context) return fail();
      const text = answer(bot, data.message, context);
      const thread =
        typeof data.thread === "string" && /^[a-f0-9-]{36}$/.test(data.thread)
          ? data.thread
          : "default";
      await messages.add({
        bot: bot.id,
        thread,
        author: "You",
        text: data.message,
        refs: context.map((c) => c[0]),
      });
      return send(
        await messages.add({ bot: bot.id, thread, author: bot.name, text }),
      );
    }
  }
  return send(await records.save(bot));
}
