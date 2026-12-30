import { spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import https from "node:https";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { buildAll } from "./dev.js";
import {
  DEFAULT_HTTPS_PORT,
  DEFAULT_HTTP_PORT,
  DEFAULT_TLS_DIR,
  DEFAULT_WORKSPACE_PORT,
  discoverLocalTargets,
  ensureTlsCerts,
} from "./local-gateway.js";
import {
  DEFAULT_DATABASE_URL,
  DEFAULT_TEST_DATABASE_URL,
  ensureDatabase,
} from "../apps/workspace/server/db.js";
import { open } from "../apps/workspace/server/data.js";

const REPO_ROOT = resolve(".");
const HOME = homedir();
const UID = process.getuid();

const LOOPBACK_IPV4 = "127.0.0.72";
const LOOPBACK_IPV6 = "fd71:7569:6e6e::1";

const HOSTS_START = "# >>> quinntyne: managed by npm run deploy:local";
const HOSTS_END = "# <<< quinntyne";

const PF_ANCHOR_NAME = "com.apple/quinntyne";
const PF_ANCHOR_PATH = "/etc/pf.anchors/local.quinntyne.forward";
const PF_DAEMON_LABEL = "local.quinntyne.forward";
const PF_DAEMON_PATH = `/Library/LaunchDaemons/${PF_DAEMON_LABEL}.plist`;
const PF_TOKEN_PATH = "/var/run/quinntyne.pf-token";

const AGENTS_DIR = join(HOME, "Library", "LaunchAgents");
const LOGS_DIR = join(HOME, "Library", "Logs");
const WS_LABEL = "local.quinntyne.workspace";
const GW_LABEL = "local.quinntyne.gateway";
const WS_PLIST = join(AGENTS_DIR, `${WS_LABEL}.plist`);
const GW_PLIST = join(AGENTS_DIR, `${GW_LABEL}.plist`);
const WS_LOG = join(LOGS_DIR, "quinntyne-workspace.log");
const GW_LOG = join(LOGS_DIR, "quinntyne-gateway.log");

function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildAgentPlist({ label, args, env, logPath }) {
  const argsXml = args
    .map((arg) => `      <string>${escapeXml(arg)}</string>`)
    .join("\n");
  const envEntries = Object.entries(env || {})
    .map(
      ([k, v]) =>
        `      <key>${escapeXml(k)}</key>\n      <string>${escapeXml(v)}</string>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${escapeXml(label)}</string>
  <key>WorkingDirectory</key>
  <string>${escapeXml(REPO_ROOT)}</string>
  <key>ProgramArguments</key>
  <array>
${argsXml}
  </array>
  <key>EnvironmentVariables</key>
  <dict>
${envEntries}
  </dict>
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <true/>
  <key>ThrottleInterval</key>
  <integer>5</integer>
  <key>StandardOutPath</key>
  <string>${escapeXml(logPath)}</string>
  <key>StandardErrorPath</key>
  <string>${escapeXml(logPath)}</string>
</dict>
</plist>
`;
}

function desiredHostsBlock(hosts) {
  const lines = [
    HOSTS_START,
    `${LOOPBACK_IPV4} ${hosts.join(" ")}`,
    `${LOOPBACK_IPV6} ${hosts.join(" ")}`,
    HOSTS_END,
  ];
  return lines.join("\n");
}

function desiredPfAnchor() {
  return [
    `rdr pass on lo0 inet proto tcp from any to ${LOOPBACK_IPV4} port 80 -> 127.0.0.1 port ${DEFAULT_HTTP_PORT}`,
    `rdr pass on lo0 inet6 proto tcp from any to ${LOOPBACK_IPV6} port 80 -> ::1 port ${DEFAULT_HTTP_PORT}`,
    `rdr pass on lo0 inet proto tcp from any to ${LOOPBACK_IPV4} port 443 -> 127.0.0.1 port ${DEFAULT_HTTPS_PORT}`,
    `rdr pass on lo0 inet6 proto tcp from any to ${LOOPBACK_IPV6} port 443 -> ::1 port ${DEFAULT_HTTPS_PORT}`,
    "",
  ].join("\n");
}

function desiredPfDaemonPlist() {
  const cmd = `/sbin/ifconfig lo0 alias ${LOOPBACK_IPV4} netmask 255.255.255.255; /sbin/ifconfig lo0 inet6 ${LOOPBACK_IPV6} prefixlen 128 alias; /sbin/pfctl -a ${PF_ANCHOR_NAME} -f ${PF_ANCHOR_PATH}; [ -s ${PF_TOKEN_PATH} ] || /sbin/pfctl -E 2>&1 | /usr/bin/awk '/Token/ {print $NF}' > ${PF_TOKEN_PATH}`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${PF_DAEMON_LABEL}</string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/sh</string>
    <string>-c</string>
    <string>${escapeXml(cmd)}</string>
  </array>
  <key>RunAtLoad</key>
  <true/>
</dict>
</plist>
`;
}

function checkNetworkState(hosts) {
  const hostsFile = existsSync("/etc/hosts")
    ? readFileSync("/etc/hosts", "utf8")
    : "";
  const hostsOk = hostsFile.includes(desiredHostsBlock(hosts));
  const pfAnchorOk =
    existsSync(PF_ANCHOR_PATH) &&
    readFileSync(PF_ANCHOR_PATH, "utf8") === desiredPfAnchor();
  const pfDaemonOk =
    existsSync(PF_DAEMON_PATH) &&
    readFileSync(PF_DAEMON_PATH, "utf8") === desiredPfDaemonPlist();
  const lo0 = spawnSync("/sbin/ifconfig", ["lo0"], { encoding: "utf8" }).stdout;
  const lo0Ok =
    lo0.includes(LOOPBACK_IPV4) && lo0.includes(LOOPBACK_IPV6);
  return {
    hostsOk,
    pfAnchorOk,
    pfDaemonOk,
    lo0Ok,
    allOk: hostsOk && pfAnchorOk && pfDaemonOk && lo0Ok,
  };
}

const NO_SUDO =
  process.argv.includes("--no-sudo") || process.env.QUINNTYNE_NO_SUDO === "1";
const GUI_AUTH =
  process.argv.includes("--gui-auth") || process.env.QUINNTYNE_GUI_AUTH === "1";

function canRunSudo() {
  if (NO_SUDO) return false;
  const check = spawnSync("sudo", ["-n", "true"], { stdio: "ignore" });
  if (check.status === 0) return true;
  if (GUI_AUTH && process.platform === "darwin") return true;
  return Boolean(process.stdin.isTTY && !process.env.CI);
}

function runSudoScript(scriptContent) {
  const scriptPath = join(tmpdir(), `quinntyne-net-${process.pid}.sh`);
  writeFileSync(scriptPath, scriptContent, { mode: 0o700 });
  try {
    const check = spawnSync("sudo", ["-n", "true"], { stdio: "ignore" });
    if (check.status === 0) {
      const result = spawnSync("sudo", ["/bin/sh", scriptPath], {
        stdio: "inherit",
      });
      return result.status === 0;
    }
    if (GUI_AUTH && process.platform === "darwin") {
      const escaped = `/bin/sh ${scriptPath}`.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
      const result = spawnSync(
        "osascript",
        ["-e", `do shell script "${escaped}" with administrator privileges`],
        { stdio: "inherit" },
      );
      return result.status === 0;
    }
    const result = spawnSync("sudo", ["/bin/sh", scriptPath], {
      stdio: "inherit",
    });
    return result.status === 0;
  } finally {
    rmSync(scriptPath, { force: true });
  }
}

function applyNetworkInstall(hosts) {
  const hostsBlock = desiredHostsBlock(hosts);
  const pfAnchor = desiredPfAnchor();
  const pfDaemon = desiredPfDaemonPlist();
  const script = `#!/bin/sh
set -eu

# 1. Update /etc/hosts managed block without touching other entries
/usr/bin/awk -v start='${HOSTS_START}' -v end='${HOSTS_END}' '
  $0 == start { skip = 1; next }
  $0 == end { skip = 0; next }
  !skip { print }
' /etc/hosts > /etc/hosts.quinntyne.tmp
printf '\\n%s\\n' '${hostsBlock.replace(/'/g, "'\\''")}' >> /etc/hosts.quinntyne.tmp
mv /etc/hosts.quinntyne.tmp /etc/hosts
chmod 644 /etc/hosts

# 2. Write pf anchor
mkdir -p /etc/pf.anchors
cat <<'EOF_PF_ANCHOR' > ${PF_ANCHOR_PATH}
${pfAnchor}EOF_PF_ANCHOR
chmod 644 ${PF_ANCHOR_PATH}

# 3. Write and load pf LaunchDaemon
cat <<'EOF_PF_DAEMON' > ${PF_DAEMON_PATH}
${pfDaemon}EOF_PF_DAEMON
chmod 644 ${PF_DAEMON_PATH}

/sbin/ifconfig lo0 alias ${LOOPBACK_IPV4} netmask 255.255.255.255 || true
/sbin/ifconfig lo0 inet6 ${LOOPBACK_IPV6} prefixlen 128 alias || true
/sbin/pfctl -a ${PF_ANCHOR_NAME} -f ${PF_ANCHOR_PATH}
[ -s ${PF_TOKEN_PATH} ] || /sbin/pfctl -E 2>&1 | /usr/bin/awk '/Token/ {print $NF}' > ${PF_TOKEN_PATH}
/bin/launchctl bootout system/${PF_DAEMON_LABEL} 2>/dev/null || true
/bin/launchctl bootstrap system ${PF_DAEMON_PATH}
/usr/bin/dscacheutil -flushcache || true
/usr/bin/killall -HUP mDNSResponder 2>/dev/null || true
`;
  return runSudoScript(script);
}

function applyNetworkUninstall() {
  const script = `#!/bin/sh
set -eu
/bin/launchctl bootout system/${PF_DAEMON_LABEL} 2>/dev/null || true
rm -f ${PF_DAEMON_PATH} ${PF_ANCHOR_PATH}
/sbin/pfctl -a ${PF_ANCHOR_NAME} -F all 2>/dev/null || true
if [ -s ${PF_TOKEN_PATH} ]; then
  /sbin/pfctl -X "$(cat ${PF_TOKEN_PATH})" 2>/dev/null || true
  rm -f ${PF_TOKEN_PATH}
fi
/sbin/ifconfig lo0 -alias ${LOOPBACK_IPV4} 2>/dev/null || true
/sbin/ifconfig lo0 inet6 ${LOOPBACK_IPV6} -alias 2>/dev/null || true

/usr/bin/awk -v start='${HOSTS_START}' -v end='${HOSTS_END}' '
  $0 == start { skip = 1; next }
  $0 == end { skip = 0; next }
  !skip { print }
' /etc/hosts > /etc/hosts.quinntyne.tmp
mv /etc/hosts.quinntyne.tmp /etc/hosts
chmod 644 /etc/hosts
/usr/bin/dscacheutil -flushcache || true
/usr/bin/killall -HUP mDNSResponder 2>/dev/null || true
`;
  return runSudoScript(script);
}

function isCertTrusted(certPath, host) {
  const res = spawnSync(
    "security",
    ["verify-cert", "-c", certPath, "-s", host, "-p", "ssl"],
    { stdio: "ignore" },
  );
  return res.status === 0;
}

function trustCaIfNeeded(tls, host) {
  if (isCertTrusted(tls.certPath, host)) {
    return { trusted: true, skippedPrompt: false };
  }
  const keychain = join(HOME, "Library", "Keychains", "login.keychain-db");
  if (!existsSync(keychain)) return { trusted: false, skippedPrompt: true };
  if (!process.stdin.isTTY || NO_SUDO) {
    return { trusted: false, skippedPrompt: true };
  }
  console.log(
    "Trusting Quinntyne Local CA in your login keychain (macOS may ask to confirm)...",
  );
  const res = spawnSync(
    "security",
    ["add-trusted-cert", "-r", "trustRoot", "-k", keychain, tls.caPath],
    { stdio: "inherit" },
  );
  return { trusted: res.status === 0, skippedPrompt: false };
}

function reloadAgent(label, plistPath) {
  spawnSync("launchctl", ["bootout", `gui/${UID}/${label}`], {
    stdio: "ignore",
  });
  for (let i = 0; i < 20; i++) {
    const stillLoaded = spawnSync("launchctl", ["print", `gui/${UID}/${label}`], {
      stdio: "ignore",
    });
    if (stillLoaded.status !== 0) break;
    spawnSync("sleep", ["0.15"]);
  }
  const boot = spawnSync("launchctl", ["bootstrap", `gui/${UID}`, plistPath], {
    encoding: "utf8",
  });
  if (boot.status !== 0) {
    throw new Error(
      `launchctl bootstrap failed for ${label}: ${boot.stderr || boot.stdout}`,
    );
  }
  spawnSync("launchctl", ["kickstart", "-k", `gui/${UID}/${label}`], {
    stdio: "ignore",
  });
}

function writeAndStartAgents(targets) {
  mkdirSync(AGENTS_DIR, { recursive: true });
  mkdirSync(LOGS_DIR, { recursive: true });

  const wsTarget = targets.find((t) => t.kind === "workspace");
  const wsEnv = {
    PATH: `/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin`,
    DATABASE_URL: DEFAULT_DATABASE_URL,
    PORT: String(DEFAULT_WORKSPACE_PORT),
    LOCAL_HOSTS: wsTarget ? wsTarget.host : "",
    HOME,
  };
  writeFileSync(
    WS_PLIST,
    buildAgentPlist({
      label: WS_LABEL,
      args: [process.execPath, join(REPO_ROOT, "apps/workspace/server/main.js")],
      env: wsEnv,
      logPath: WS_LOG,
    }),
  );

  const gwEnv = {
    PATH: `/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin`,
    GATEWAY_HTTP_PORT: String(DEFAULT_HTTP_PORT),
    GATEWAY_HTTPS_PORT: String(DEFAULT_HTTPS_PORT),
    WORKSPACE_PORT: String(DEFAULT_WORKSPACE_PORT),
    HOME,
  };
  writeFileSync(
    GW_PLIST,
    buildAgentPlist({
      label: GW_LABEL,
      args: [process.execPath, join(REPO_ROOT, "scripts/local-gateway.js")],
      env: gwEnv,
      logPath: GW_LOG,
    }),
  );

  reloadAgent(WS_LABEL, WS_PLIST);
  reloadAgent(GW_LABEL, GW_PLIST);
}

function probeHttps({ connectHost, port, servername, path, ca }) {
  return new Promise((resolveProbe) => {
    const start = performance.now();
    const req = https.request(
      {
        hostname: connectHost,
        port,
        servername,
        path,
        method: "GET",
        ca,
        timeout: 4000,
        headers: { Host: servername },
      },
      (res) => {
        res.resume();
        resolveProbe({
          ok: res.statusCode >= 200 && res.statusCode < 400,
          status: res.statusCode,
          ms: Math.round(performance.now() - start),
        });
      },
    );
    req.on("error", (error) => {
      resolveProbe({
        ok: false,
        status: 0,
        error: error.code || error.message,
        ms: Math.round(performance.now() - start),
      });
    });
    req.on("timeout", () => {
      req.destroy();
      resolveProbe({ ok: false, status: 0, error: "TIMEOUT", ms: 4000 });
    });
    req.end();
  });
}

async function waitForGateway(ca, firstTarget, networkReady) {
  const path = firstTarget.kind === "workspace" ? "/today" : "/";
  const connectHost = networkReady ? firstTarget.host : "127.0.0.1";
  const port = networkReady ? 443 : DEFAULT_HTTPS_PORT;
  for (let i = 0; i < 20; i++) {
    const res = await probeHttps({
      connectHost,
      port,
      servername: firstTarget.host,
      path,
      ca,
    });
    if (res.ok) return true;
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
}

async function verifyEndpoints(targets, ca, networkReady) {
  console.log("\nEndpoint verification:");
  let allGatewayOk = true;
  let allDomainOk = true;

  for (const target of targets) {
    const path = target.kind === "workspace" ? "/today" : "/";
    if (networkReady) {
      const pub = await probeHttps({
        connectHost: target.host,
        port: 443,
        servername: target.host,
        path,
        ca,
      });
      if (!pub.ok) {
        allDomainOk = false;
        allGatewayOk = false;
      }
      const domainStr = pub.ok
        ? `https://${target.host}${path} -> ${pub.status} (${pub.ms}ms)`
        : `https://${target.host}${path} -> FAIL (${pub.error || pub.status})`;
      console.log(`  - ${target.key.padEnd(12)} ${domainStr}`);
    } else {
      const gw = await probeHttps({
        connectHost: "127.0.0.1",
        port: DEFAULT_HTTPS_PORT,
        servername: target.host,
        path,
        ca,
      });
      if (!gw.ok) allGatewayOk = false;
      allDomainOk = false;
      const gwStr = gw.ok
        ? `gateway:${DEFAULT_HTTPS_PORT} ${gw.status} (${gw.ms}ms)`
        : `gateway:${DEFAULT_HTTPS_PORT} FAIL (${gw.error || gw.status})`;
      console.log(`  - ${target.key.padEnd(12)} ${gwStr} | pending /etc/hosts + pf`);
    }
  }
  return { allGatewayOk, allDomainOk };
}

async function setupDatabases() {
  await ensureDatabase(DEFAULT_DATABASE_URL);
  await ensureDatabase(DEFAULT_TEST_DATABASE_URL);
  const db = await open(DEFAULT_DATABASE_URL);
  await db.close();
}

function agentStatus(label) {
  const res = spawnSync("launchctl", ["list", label], { encoding: "utf8" });
  if (res.status !== 0) return { loaded: false, pid: null };
  const pidMatch = res.stdout.match(/"PID"\s*=\s*(\d+);/);
  return { loaded: true, pid: pidMatch ? Number(pidMatch[1]) : null };
}

async function cmdDeploy({ redeploy = false } = {}) {
  const targets = discoverLocalTargets();
  const hosts = targets.map((t) => t.host);

  console.log("1. Setting up PostgreSQL databases...");
  await setupDatabases();

  console.log("2. Building workspace and all public sites...");
  await buildAll();

  console.log("3. Ensuring local TLS CA and multi-SAN certificate...");
  const tls = ensureTlsCerts({ tlsDir: DEFAULT_TLS_DIR, hosts });
  const trust = trustCaIfNeeded(tls, hosts[0]);

  let net = checkNetworkState(hosts);
  if (!redeploy && !net.allOk) {
    console.log("4. Configuring /etc/hosts, lo0 alias, and pf forwarding...");
    if (canRunSudo()) {
      const ok = applyNetworkInstall(hosts);
      if (!ok) {
        console.warn("Privileged network setup failed or was cancelled.");
      }
      net = checkNetworkState(hosts);
    } else {
      console.log(
        "   Skipping privileged network setup (no interactive TTY / sudo password).",
      );
    }
  }

  console.log("5. Installing and restarting LaunchAgents...");
  writeAndStartAgents(targets);

  const ca = readFileSync(tls.caPath);
  const ready = await waitForGateway(ca, targets[0], net.allOk);
  if (!ready) {
    // Give workspace a brief extra moment
    await new Promise((r) => setTimeout(r, 1000));
  }
  const probe = await verifyEndpoints(targets, ca, net.allOk);

  const pendingSteps = [];
  if (!net.allOk) {
    pendingSteps.push(
      "Run `npm run deploy:local` in an interactive terminal once to configure /etc/hosts, lo0 (127.0.0.72), and pf forwarding.",
    );
  }
  if (!trust.trusted) {
    pendingSteps.push(
      `Trust ${tls.caPath} in your login keychain (handled automatically when running \`npm run deploy:local\` interactively).`,
    );
  }

  if (pendingSteps.length) {
    console.log("\nPending interactive step(s):");
    for (const step of pendingSteps) console.log(`  - ${step}`);
  } else if (probe.allGatewayOk && probe.allDomainOk) {
    console.log("\nAll 7 applications are deployed and reachable over HTTPS.");
  }

  if (!probe.allGatewayOk) {
    process.exitCode = 1;
  }
}

async function cmdUndeploy() {
  console.log("Stopping and removing user LaunchAgents...");
  for (const [label, plist] of [
    [WS_LABEL, WS_PLIST],
    [GW_LABEL, GW_PLIST],
  ]) {
    spawnSync("launchctl", ["bootout", `gui/${UID}/${label}`], {
      stdio: "ignore",
    });
    if (existsSync(plist)) rmSync(plist, { force: true });
  }

  if (canRunSudo()) {
    console.log("Removing /etc/hosts block, lo0 alias, and pf LaunchDaemon...");
    applyNetworkUninstall();
  } else {
    console.log(
      "Skipped privileged cleanup (run `npm run undeploy:local` interactively to remove /etc/hosts, lo0 alias, and pf daemon).",
    );
  }
}

async function cmdStatus() {
  const targets = discoverLocalTargets();
  const hosts = targets.map((t) => t.host);
  console.log("PostgreSQL:");
  try {
    const db = await open(DEFAULT_DATABASE_URL);
    await db.one("SELECT 1 AS ok");
    await db.close();
    console.log(`  - connected (${DEFAULT_DATABASE_URL})`);
  } catch (error) {
    console.log(`  - ERROR (${error.message})`);
  }

  console.log("\nLaunchAgents:");
  for (const label of [WS_LABEL, GW_LABEL]) {
    const st = agentStatus(label);
    console.log(
      `  - ${label}: ${st.loaded ? `loaded (pid ${st.pid ?? "starting"})` : "not loaded"}`,
    );
  }

  const net = checkNetworkState(hosts);
  console.log("\nNetwork:");
  console.log(`  - /etc/hosts block:   ${net.hostsOk ? "ok" : "missing/stale"}`);
  console.log(`  - lo0 alias:          ${net.lo0Ok ? `ok (${LOOPBACK_IPV4}, ${LOOPBACK_IPV6})` : "missing"}`);
  console.log(`  - pf anchor & daemon: ${net.pfAnchorOk && net.pfDaemonOk ? "ok" : "missing/stale"}`);

  const caPath = join(DEFAULT_TLS_DIR, "ca.pem");
  const certPath = join(DEFAULT_TLS_DIR, "server.pem");
  const trusted = existsSync(certPath) && isCertTrusted(certPath, hosts[0]);
  console.log(`  - local TLS CA trust: ${trusted ? "trusted" : "not trusted yet"}`);

  if (existsSync(caPath)) {
    const ca = readFileSync(caPath);
    await verifyEndpoints(targets, ca, net.allOk);
  }
}

function cmdLogs() {
  for (const [title, path] of [
    ["Workspace", WS_LOG],
    ["Gateway", GW_LOG],
  ]) {
    console.log(`\n=== ${title} (${path}) ===`);
    if (!existsSync(path)) {
      console.log("(no log file yet)");
      continue;
    }
    const lines = readFileSync(path, "utf8").trimEnd().split("\n");
    console.log(lines.slice(-30).join("\n"));
  }
}

const command = process.argv[2] || "deploy";
try {
  switch (command) {
    case "deploy":
      await cmdDeploy({ redeploy: false });
      break;
    case "redeploy":
      await cmdDeploy({ redeploy: true });
      break;
    case "undeploy":
      await cmdUndeploy();
      break;
    case "status":
      await cmdStatus();
      break;
    case "logs":
      cmdLogs();
      break;
    default:
      throw new Error(
        `Unknown command: ${command}. Use deploy, redeploy, undeploy, status, or logs.`,
      );
  }
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
