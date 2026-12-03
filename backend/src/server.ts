import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./modules/shared/prisma.js";

const app = createApp();

const server = app.listen(env.PORT, () => {
  console.log(`ATS backend em http://localhost:${env.PORT}`);
});

async function shutdown() {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}

process.on("SIGINT", () => {
  void shutdown();
});
process.on("SIGTERM", () => {
  void shutdown();
});
