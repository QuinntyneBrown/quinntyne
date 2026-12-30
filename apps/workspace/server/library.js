import { protect, reveal } from "./private.js";
import { confine } from "./roots.js";
import { createReadStream, statSync } from "node:fs";
import { pipeline } from "node:stream/promises";

export async function stream(db, id, req, res) {
  const numId = Number(id);
  if (!Number.isInteger(numId)) return res.writeHead(404).end();
  const row = await db.one(
    "SELECT body FROM library WHERE id = $1 AND kind = 'videos'",
    [numId],
  );
  if (!row) return res.writeHead(404).end();
  const file = await confine(
    db,
    JSON.parse(await reveal(db, "videos", row.body)).path,
  );
  const size = statSync(file).size;
  const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
  const start = range ? Number(range[1]) : 0;
  const end = range?.[2] ? Math.min(size - 1, Number(range[2])) : size - 1;
  if (start > end || !Number.isSafeInteger(start) || !Number.isSafeInteger(end))
    return res.writeHead(416).end();
  res.setHeader("Accept-Ranges", "bytes");
  if (range)
    res.setHeader("Content-Range", "bytes " + start + "-" + end + "/" + size);
  res.writeHead(range ? 206 : 200, {
    "Content-Type": /\.mp4$/i.test(file) ? "video/mp4" : "video/webm",
    "Content-Length": end - start + 1,
  });
  return pipeline(createReadStream(file, { start, end }), res);
}

export async function library(db, method, path, data, send, res) {
  const match = path.match(/^\/api\/(documents|videos)(?:\/(\d+))?$/);
  if (!match) return res.writeHead(404).end();
  const [, kind, id] = match;
  const decode = async (r) => ({
    ...JSON.parse(await reveal(db, kind, r.body)),
    id: r.id,
    revision: r.revision,
  });
  const encode = async (row) => protect(db, kind, JSON.stringify(row));
  if (method === "GET" && !id) {
    const rows = await db.all(
      "SELECT * FROM library WHERE kind = $1 ORDER BY id DESC",
      [kind],
    );
    return send(await Promise.all(rows.map(decode)));
  }
  if (
    method === "POST" &&
    !id &&
    typeof data?.title === "string" &&
    data.title.trim() &&
    data.title.length <= 300
  )
    return send(
      await db.one(
        "INSERT INTO library(kind, body) VALUES ($1, $2) RETURNING id",
        [kind, await encode({ title: data.title.trim(), text: "" })],
      ),
    );
  if (method === "PATCH" && id) {
    const numId = Number(id);
    const record = await db.one(
      "SELECT * FROM library WHERE kind = $1 AND id = $2",
      [kind, numId],
    );
    if (!record || record.revision !== data?.revision)
      return res.writeHead(409).end();
    const row = await decode(record);
    if (kind === "videos" && data.path !== undefined) {
      const targetPath = await confine(db, data.path);
      if (!/\.(webm|mp4)$/i.test(targetPath) || !statSync(targetPath).isFile())
        return res.writeHead(400).end();
      row.path = targetPath;
    } else {
      if (
        typeof data.text !== "string" ||
        !data.text.trim() ||
        data.text.length > 100000
      )
        return res.writeHead(400).end();
      row.text = data.text;
    }
    return send(
      await db.one(
        "UPDATE library SET body = $1, revision = revision + 1 WHERE id = $2 RETURNING revision",
        [await encode(row), numId],
      ),
    );
  }
  res.writeHead(400).end();
}
