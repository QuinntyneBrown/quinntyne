import { protect, reveal } from "./private.js";
import { confine } from "./roots.js";
import { createReadStream, statSync } from "node:fs";
import { pipeline } from "node:stream/promises";

export function stream(db, id, req, res) {
  const row = db
    .prepare("SELECT body FROM library WHERE id=? AND kind='videos'")
    .get(id);
  if (!row) return res.writeHead(404).end();
  const file = confine(db, JSON.parse(reveal(db, "videos", row.body)).path);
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

export function library(db, method, path, data, send, res) {
  const match = path.match(/^\/api\/(documents|videos)(?:\/(\d+))?$/);
  if (!match) return res.writeHead(404).end();
  const [, kind, id] = match;
  const decode = (r) => ({
    ...JSON.parse(reveal(db, kind, r.body)),
    id: r.id,
    revision: r.revision,
  });
  const encode = (row) => protect(db, kind, JSON.stringify(row));
  if (method === "GET" && !id)
    return send(
      db
        .prepare("SELECT * FROM library WHERE kind=? ORDER BY id DESC")
        .all(kind)
        .map(decode),
    );
  if (
    method === "POST" &&
    !id &&
    typeof data?.title === "string" &&
    data.title.trim() &&
    data.title.length <= 300
  )
    return send(
      db
        .prepare("INSERT INTO library(kind,body) VALUES (?,?) RETURNING id")
        .get(kind, encode({ title: data.title.trim(), text: "" })),
    );
  if (method === "PATCH" && id) {
    const record = db
      .prepare("SELECT * FROM library WHERE kind=? AND id=?")
      .get(kind, id);
    if (!record || record.revision !== data?.revision)
      return res.writeHead(409).end();
    const row = decode(record);
    if (kind === "videos" && data.path !== undefined) {
      const path = confine(db, data.path);
      if (!/\.(webm|mp4)$/i.test(path) || !statSync(path).isFile())
        return res.writeHead(400).end();
      row.path = path;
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
      db
        .prepare(
          "UPDATE library SET body=?,revision=revision+1 WHERE id=? RETURNING revision",
        )
        .get(encode(row), id),
    );
  }
  res.writeHead(400).end();
}
