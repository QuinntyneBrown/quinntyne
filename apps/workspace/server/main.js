import { start } from "./host.js";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { configuration, enroll } from "./remote.js";

function parsePort(value) {
  const port = Number(value);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error(`Invalid port: ${value}`);
  }
  return port;
}

function optionValue(args, flag) {
  const index = args.indexOf(flag);
  if (index === -1) return undefined;
  const value = args[index + 1];
  if (value === undefined || value.startsWith("--")) {
    throw new Error(`Missing value for ${flag}`);
  }
  return value;
}

const args = process.argv.slice(2);
if (args.includes("--enroll")) {
  await enroll();
  process.exit(0);
}
const remote = args.includes("--remote")
  ? configuration(args.slice(args.indexOf("--remote") + 1))
  : undefined;

const rawPort = optionValue(args, "--port") ?? process.env.PORT;
const requestedPort = rawPort !== undefined ? parsePort(rawPort) : 4280;

const rawDb = optionValue(args, "--db");
let dbPath;
if (rawDb === ":memory:") {
  dbPath = ":memory:";
} else if (rawDb) {
  mkdirSync(dirname(rawDb), { recursive: true, mode: 0o700 });
  dbPath = rawDb;
} else {
  const directory = join(homedir(), ".life-os");
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  dbPath = join(directory, "workspace.sqlite");
}

const { port, close } = await start(requestedPort, dbPath, {
  readOnly: args.includes("--read-only"),
  viewer: args.includes("--viewer"),
  remote,
});

let closing = false;
async function shutdown() {
  if (closing) return;
  closing = true;
  try {
    await close();
  } finally {
    process.exit(0);
  }
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

console.log(
  "Life OS running at " +
    (remote ? "https://" + remote.hostname : "http://127.0.0.1") +
    ":" +
    port +
    "/today",
);
