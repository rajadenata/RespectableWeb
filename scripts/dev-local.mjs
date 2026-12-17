import { spawn } from "node:child_process";

const npmCli = process.env.npm_execpath;
const useShell = !npmCli;
const command = npmCli && npmCli.endsWith(".js") ? process.execPath : npmCli || "npm";
const baseArgs = npmCli && npmCli.endsWith(".js") ? [npmCli] : [];
const children = [];

const env = {
  ...process.env,
  DATABASE_URL:
    process.env.DATABASE_URL ?? "file:./dev.db",
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET ?? "dev-secret",
  PUBLIC_API_URL: process.env.PUBLIC_API_URL ?? "http://127.0.0.1:4000",
  API_BASE_URL: process.env.API_BASE_URL ?? "http://127.0.0.1:4000",
};

function start(label, args, extraEnv = {}) {
  const child = spawn(command, [...baseArgs, ...args], {
    cwd: process.cwd(),
    env: { ...env, ...extraEnv },
    shell: useShell,
    stdio: ["ignore", "pipe", "pipe"],
  });
  const prefix = `[${label}]`;
  for (const stream of [child.stdout, child.stderr]) {
    stream?.on("data", (chunk) => {
      const text = String(chunk).replace(/\s+$/, "");
      if (text) process.stdout.write(`${prefix} ${text}\n`);
    });
  }
  child.on("exit", (code) => {
    process.stdout.write(`${prefix} exited with code ${code ?? 0}\n`);
  });
  children.push(child);
  return child;
}

function startNode(label, script, args = [], extraEnv = {}) {
  const child = spawn(process.execPath, [script, ...args], {
    cwd: process.cwd(),
    env: { ...env, ...extraEnv },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const prefix = `[${label}]`;
  for (const stream of [child.stdout, child.stderr]) {
    stream?.on("data", (chunk) => {
      const text = String(chunk).replace(/\s+$/, "");
      if (text) process.stdout.write(`${prefix} ${text}\n`);
    });
  }
  child.on("exit", (code) => process.stdout.write(`${prefix} exited with code ${code ?? 0}\n`));
  children.push(child);
  return child;
}

startNode("api", "node_modules/tsx/dist/cli.mjs", ["apps/api/src/server.ts"], {
  ...(process.env.PORT ? { PORT: process.env.PORT } : {}),
});
start("web", ["run", "dev", "-w", "respectable-web"], { PORT: "3000" });

function shutdown() {
  for (const child of children) {
    if (child.exitCode !== null) continue;
    if (process.platform === "win32") {
      spawn("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    } else {
      child.kill("SIGTERM");
    }
  }
  setTimeout(() => process.exit(0), 300);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
process.on("exit", () => {
  // Pastikan proses anak tidak hidup sendiri saat parent keluar.
  if (process.platform === "win32") {
    for (const child of children) {
      if (child.exitCode === null) spawn("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    }
  }
});
