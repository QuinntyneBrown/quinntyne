import { randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import pg from "pg";

const { Pool, Client } = pg;

export const DEFAULT_DATABASE_URL =
  process.env.DATABASE_URL || "postgres://127.0.0.1:5432/quinntyne_workspace";
export const DEFAULT_TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ||
  "postgres://127.0.0.1:5432/quinntyne_workspace_test";

const IDENT_RE = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

function assertIdentifier(name, label) {
  if (typeof name !== "string" || !IDENT_RE.test(name)) {
    throw new Error(`Invalid PostgreSQL ${label}: ${name}`);
  }
  return name;
}

function parseConnection(connectionString) {
  const url = new URL(connectionString);
  if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") {
    throw new Error(`Unsupported database URL protocol: ${url.protocol}`);
  }
  const database = decodeURIComponent(url.pathname.replace(/^\/+/, ""));
  assertIdentifier(database, "database name");
  const schemaParam = url.searchParams.get("schema");
  url.searchParams.delete("schema");
  const schema = schemaParam
    ? assertIdentifier(schemaParam, "schema name")
    : undefined;
  const adminUrl = new URL(url.toString());
  adminUrl.pathname = "/postgres";
  return {
    database,
    schema,
    connectionString: url.toString(),
    adminUrl: adminUrl.toString(),
  };
}

function quoteIdent(name) {
  return `"${assertIdentifier(name, "identifier")}"`;
}

const ensuredDatabases = new Map();

export async function ensureDatabase(connectionString) {
  const info = parseConnection(connectionString);
  if (ensuredDatabases.has(info.connectionString)) {
    return ensuredDatabases.get(info.connectionString);
  }
  const promise = (async () => {
    const client = new Client({ connectionString: info.adminUrl });
    await client.connect();
    try {
      const lookup = () => client.query(
        "SELECT 1 FROM pg_database WHERE datname = $1",
        [info.database],
      );
      if ((await lookup()).rowCount === 0) {
        try {
          await client.query(`CREATE DATABASE ${quoteIdent(info.database)}`);
        } catch (error) {
          if (error?.code === "42P04") return;
          // Another worker can commit between our lookup and catalog insertion.
          if (error?.code !== "23505" ||
              error.constraint !== "pg_database_datname_index" ||
              !(await lookup()).rowCount) throw error;
        }
      }
    } finally {
      await client.end();
    }
  })();
  ensuredDatabases.set(info.connectionString, promise);
  try {
    await promise;
  } catch (error) {
    ensuredDatabases.delete(info.connectionString);
    throw error;
  }
}

export async function resetDatabase(connectionString) {
  const info = parseConnection(connectionString);
  ensuredDatabases.delete(info.connectionString);
  const client = new Client({ connectionString: info.adminUrl });
  await client.connect();
  try {
    await client.query(
      "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND pid <> pg_backend_pid()",
      [info.database],
    );
    await client.query(`DROP DATABASE IF EXISTS ${quoteIdent(info.database)}`);
    await client.query(`CREATE DATABASE ${quoteIdent(info.database)}`);
  } finally {
    await client.end();
  }
}

function wrapQueryable(runner, meta) {
  const obj = {
    ...meta,
    async query(sql, params = []) {
      return runner.query(sql, params);
    },
    async one(sql, params = []) {
      const result = await runner.query(sql, params);
      return result.rows[0];
    },
    async all(sql, params = []) {
      const result = await runner.query(sql, params);
      return result.rows;
    },
    async exec(sql) {
      await runner.query(sql);
    },
  };
  return obj;
}

export async function createDb(target) {
  let connectionString;
  let schema = "public";
  let storageDir = null;
  let persistent = false;
  let dropOnClose = false;
  let max = 10;

  if (!target || target === ":memory:") {
    connectionString = DEFAULT_TEST_DATABASE_URL;
    schema = `t_${randomBytes(8).toString("hex")}`;
    persistent = false;
    dropOnClose = true;
    max = 6;
  } else if (typeof target === "string") {
    const parsed = parseConnection(target);
    connectionString = parsed.connectionString;
    if (parsed.schema) schema = parsed.schema;
    persistent = true;
    storageDir = process.env.LIFE_OS_DIR || join(homedir(), ".life-os");
  } else if (typeof target === "object") {
    const rawUrl = target.connectionString || DEFAULT_TEST_DATABASE_URL;
    const parsed = parseConnection(rawUrl);
    connectionString = parsed.connectionString;
    schema = assertIdentifier(
      target.schema || parsed.schema || "public",
      "schema name",
    );
    persistent = target.persistent !== false;
    dropOnClose = Boolean(target.dropOnClose);
    storageDir =
      target.storageDir !== undefined
        ? target.storageDir
        : persistent
          ? process.env.LIFE_OS_DIR || join(homedir(), ".life-os")
          : null;
    max = target.max || 8;
  } else {
    throw new Error(`Unsupported database target: ${typeof target}`);
  }

  const parsed = parseConnection(connectionString);
  await ensureDatabase(parsed.connectionString);

  if (schema !== "public") {
    const client = new Client({ connectionString: parsed.connectionString });
    await client.connect();
    try {
      await client.query(`CREATE SCHEMA IF NOT EXISTS ${quoteIdent(schema)}`);
    } finally {
      await client.end();
    }
  }

  if (storageDir) {
    mkdirSync(storageDir, { recursive: true, mode: 0o700 });
  }

  const pool = new Pool({
    connectionString: parsed.connectionString,
    max,
    options: `-c search_path=${schema},public`,
  });

  const identity = `${parsed.connectionString}#${schema}`;
  const db = wrapQueryable(pool, {
    isTransaction: false,
    persistent,
    storageDir,
    schema,
    database: parsed.database,
    connectionString: parsed.connectionString,
    identity,
  });
  db.root = db;

  let closed = false;
  db.transaction = async (fn) => {
    const client = await pool.connect();
    const tx = wrapQueryable(client, {
      isTransaction: true,
      persistent,
      storageDir,
      schema,
      database: parsed.database,
      connectionString: parsed.connectionString,
      identity,
      root: db,
    });
    tx.transaction = async (nestedFn) => nestedFn(tx);
    await client.query("BEGIN");
    try {
      const result = await fn(tx);
      if (result && result.__rollback === true) {
        await client.query("ROLLBACK");
        return result;
      }
      await client.query("COMMIT");
      return result;
    } catch (error) {
      try {
        await client.query("ROLLBACK");
      } catch {}
      throw error;
    } finally {
      client.release();
    }
  };

  db.dropSchema = async () => {
    if (schema === "public") return;
    const client = new Client({ connectionString: parsed.connectionString });
    await client.connect();
    try {
      await client.query(
        `DROP SCHEMA IF EXISTS ${quoteIdent(schema)} CASCADE`,
      );
    } finally {
      await client.end();
    }
  };

  db.close = async () => {
    if (closed) return;
    closed = true;
    try {
      await pool.end();
    } finally {
      if (dropOnClose && schema !== "public") {
        await db.dropSchema().catch(() => {});
      }
    }
  };

  return db;
}

export async function dropSchema(connectionString, schema) {
  const parsed = parseConnection(connectionString);
  assertIdentifier(schema, "schema name");
  if (schema === "public") {
    throw new Error("Refusing to drop public schema");
  }
  const client = new Client({ connectionString: parsed.connectionString });
  await client.connect();
  try {
    await client.query(`DROP SCHEMA IF EXISTS ${quoteIdent(schema)} CASCADE`);
  } finally {
    await client.end();
  }
}
