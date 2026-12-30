import { protect, reveal } from "./private.js";
export function initStore(db) {
  db.exec(
    "CREATE TABLE IF NOT EXISTS records (id INTEGER PRIMARY KEY, kind TEXT NOT NULL, body BLOB NOT NULL)",
  );
}
export function store(db, kind) {
  const decode = (row) =>
    row && { ...JSON.parse(reveal(db, kind, row.body)), id: row.id };
  const encode = (row) => protect(db, kind, JSON.stringify(row));
  return {
    all: () =>
      db
        .prepare("SELECT * FROM records WHERE kind=? ORDER BY id DESC")
        .all(kind)
        .map(decode),
    get: (id) =>
      decode(
        db.prepare("SELECT * FROM records WHERE kind=? AND id=?").get(kind, id),
      ),
    add: (row) =>
      db
        .prepare("INSERT INTO records(kind,body) VALUES (?,?) RETURNING id")
        .get(kind, encode(row)),
    save: (row) =>
      db
        .prepare("UPDATE records SET body=? WHERE kind=? AND id=? RETURNING id")
        .get(encode(row), kind, row.id),
    remove: (id) =>
      db
        .prepare("DELETE FROM records WHERE kind=? AND id=? RETURNING id")
        .get(kind, id),
  };
}
