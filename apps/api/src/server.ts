import http from "node:http";
import { prisma } from "./common/database/prisma";
import logger from "./common/logger/logger";
import { apiConfig } from "./common/config/config";
import createApp from "./app";

async function main() {
  const app = createApp();
  await prisma.$connect();

  const server = http.createServer(app);
  server.on("error", (error) => {
    logger.error({ event: "api.server.error", message: error.message });
    process.exit(1);
  });

  await new Promise<void>((resolve) => server.listen(apiConfig.PORT, "0.0.0.0", resolve));
  logger.info({ event: "api.listening", port: apiConfig.PORT, nodeEnv: apiConfig.NODE_ENV }, `API listening on :${apiConfig.PORT}`);

  const shutdown = () => {
    logger.info({ event: "api.shutdown" }, "shutting down");
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

void main().catch((error) => {
  logger.error({ event: "api.startup.error", message: error.message });
  process.exit(1);
});
