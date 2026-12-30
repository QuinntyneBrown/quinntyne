import sharp from "sharp";
import { createHash } from "node:crypto";
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
export function initPhotos(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS photos (
   id INTEGER PRIMARY KEY, collection TEXT NOT NULL, name TEXT NOT NULL, description TEXT NOT NULL,
   picked INTEGER DEFAULT 0, master BLOB NOT NULL, digest TEXT NOT NULL, mime TEXT NOT NULL,
   preview BLOB NOT NULL, edited BLOB, batch INTEGER NOT NULL);
   CREATE TABLE IF NOT EXISTS thumbnails (id INTEGER PRIMARY KEY REFERENCES photos(id), image BLOB NOT NULL);
   CREATE TRIGGER IF NOT EXISTS immutable_image BEFORE UPDATE OF master,digest ON photos
     BEGIN SELECT RAISE(ABORT,'Immutable master'); END;
   CREATE TABLE IF NOT EXISTS galleries (collection TEXT PRIMARY KEY, frames TEXT NOT NULL);`);
}
export async function preparePhotos(data) {
  if (
    !data?.collection?.trim() ||
    data.collection.length > 160 ||
    !Array.isArray(data.files) ||
    !data.files.length ||
    data.files.length > 24
  )
    throw Error();
  const files = [];
  for (const file of data.files) {
    if (
      typeof file.name !== "string" ||
      !file.name.trim() ||
      file.name.length > 300
    )
      throw Error();
    const master = Buffer.from(file.bytes, "base64");
    const image = sharp(master, {
      limitInputPixels: 60000000,
      failOn: "error",
    });
    const info = await image.metadata();
    if (!["jpeg", "png", "webp"].includes(info.format)) throw Error();
    const preview = await image
      .rotate()
      .resize(1800, 1800, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 88 })
      .toBuffer();
    const thumb = await sharp(preview)
      .resize({ width: 400, withoutEnlargement: true })
      .jpeg()
      .toBuffer();
    files.push({
      thumb,
      name: file.name,
      master,
      digest: hash(master),
      mime: "image/" + info.format,
      preview,
    });
  }
  return { collection: data.collection.trim(), files };
}
export function photoBytes(db, match, res) {
  const [, id, kind] = match;
  if (kind === "thumb") {
    const thumb = db.prepare("SELECT image FROM thumbnails WHERE id=?").get(id);
    if (thumb)
      return res
        .writeHead(200, { "Content-Type": "image/jpeg" })
        .end(thumb.image);
  }
  const row = db
    .prepare(
      kind === "master"
        ? "SELECT master,digest,mime FROM photos WHERE id=?"
        : "SELECT preview,edited FROM photos WHERE id=?",
    )
    .get(id);
  if (!row) return res.writeHead(404).end();
  if (kind === "master" && hash(row.master) !== row.digest)
    throw Error("Master integrity error");
  const value =
    kind === "master"
      ? row.master
      : kind === "edited"
        ? row.edited
        : row.preview;
  if (!value) return res.writeHead(404).end();
  return res
    .writeHead(200, {
      "Content-Type": kind === "master" ? row.mime : "image/jpeg",
    })
    .end(value);
}
export async function editPhoto(db, id) {
  const row = db.prepare("SELECT master,digest FROM photos WHERE id=?").get(id);
  if (!row || hash(row.master) !== row.digest) throw Error("Missing master");
  return sharp(row.master)
    .rotate()
    .resize(2400, 2400, { fit: "inside", withoutEnlargement: true })
    .grayscale()
    .jpeg({ quality: 92 })
    .toBuffer();
}
export function photos(db, method, path, data, send, res) {
  if (path === "/api/photos" && method === "GET")
    return send(
      db
        .prepare(
          "SELECT id,collection,name,description,picked,batch,edited IS NOT NULL AS saved FROM photos ORDER BY id",
        )
        .all(),
    );
  if (path === "/api/photos" && method === "POST") {
    const batch = db
      .prepare("SELECT coalesce(max(batch),0)+1 AS id FROM photos")
      .get().id;
    const insert = db.prepare(
      "INSERT INTO photos(collection,name,description,master,digest,mime,preview,batch) VALUES (?,?,?,?,?,?,?,?)",
    );
    for (const f of data.files) {
      const { lastInsertRowid } = insert.run(
        data.collection,
        f.name,
        f.name,
        f.master,
        f.digest,
        f.mime,
        f.preview,
        batch,
      );
      db.prepare("INSERT INTO thumbnails VALUES (?,?)").run(
        lastInsertRowid,
        f.thumb,
      );
    }
    return send({ batch });
  }
  if (method === "POST" && path === "/api/gallery") {
    if (
      !Array.isArray(data?.ids) ||
      !data.ids.length ||
      !data.ids.every(
        (id) =>
          Number.isInteger(id) &&
          db
            .prepare("SELECT id FROM photos WHERE collection=? AND id=?")
            .get(data.collection, id),
      )
    )
      return res.writeHead(400).end();
    db.prepare("INSERT OR REPLACE INTO galleries VALUES (?,?)").run(
      data.collection,
      JSON.stringify(data.ids),
    );
    return send({ saved: true });
  }
  const match = path.match(/^\/api\/photos\/(\d+)$/);
  if (match && method === "PATCH") {
    const id = match[1];
    let row;
    if (Buffer.isBuffer(data))
      row = db
        .prepare("UPDATE photos SET edited=? WHERE id=? RETURNING id")
        .get(data, id);
    else if (typeof data?.picked === "boolean")
      row = db
        .prepare("UPDATE photos SET picked=? WHERE id=? RETURNING id")
        .get(+data.picked, id);
    else if (
      typeof data?.description === "string" &&
      data.description.trim() &&
      data.description.length <= 4000
    )
      row = db
        .prepare("UPDATE photos SET description=? WHERE id=? RETURNING id")
        .get(data.description.trim(), id);
    if (row) return send(row);
  }
  return res.writeHead(400).end();
}
