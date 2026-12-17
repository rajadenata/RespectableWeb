import { apiConfig } from "../config/config";

const levelOrder: Record<string, number> = { trace: 0, debug: 1, info: 2, warn: 3, error: 4, fatal: 5 };

function log(level: keyof typeof levelOrder, obj: Record<string, unknown>, message?: string) {
  if ((levelOrder[level] ?? 0) < (levelOrder[apiConfig.LOG_LEVEL] ?? 1)) return;
  const payload: Record<string, unknown> = {
    level,
    time: new Date().toISOString(),
    pid: process.pid,
    ...obj,
  };
  if (message) payload.message = message;
  process.stdout.write(`${JSON.stringify(payload)}\n`);
}

export const logger = {
  trace: (obj: Record<string, unknown>, message?: string) => log("trace", obj, message),
  debug: (obj: Record<string, unknown>, message?: string) => log("debug", obj, message),
  info: (obj: Record<string, unknown>, message?: string) => log("info", obj, message),
  warn: (obj: Record<string, unknown>, message?: string) => log("warn", obj, message),
  error: (obj: Record<string, unknown>, message?: string) => log("error", obj, message),
};

export default logger;
