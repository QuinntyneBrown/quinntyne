import { start } from "./host.js";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { configuration, enroll } from "./remote.js";
const args = process.argv.slice(2);
if (args.includes("--enroll")) {
  await enroll();
  process.exit(0);
}
const remote = args.includes("--remote")
  ? configuration(args.slice(args.indexOf("--remote") + 1))
  : undefined;
const directory = join(homedir(), ".life-os");
mkdirSync(directory, { recursive: true, mode: 0o700 });
const { port } = await start(4280, join(directory, "workspace.sqlite"), {
  readOnly: args.includes("--read-only"),
  viewer: args.includes("--viewer"),
  remote,
});
console.log(
  "Life OS running at " +
    (remote ? "https://" + remote.hostname : "http://127.0.0.1") +
    ":" +
    port +
    "/today",
);
