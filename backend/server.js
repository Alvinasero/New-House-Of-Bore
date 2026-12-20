import { createApp } from './src/app.js';
import { readEnv } from './src/config/env.js';
import { disconnectPrisma, getPrisma } from './src/config/database.js';

let env;
try {
  env = readEnv();
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exit(1);
}

const prisma = getPrisma();
const app = createApp({ env, prisma });
const server = app.listen(env.PORT, () => {
  process.stdout.write(`HOUSE OF BORE API listening on port ${env.PORT} (${env.NODE_ENV})\n`);
});

async function shutdown(signal) {
  process.stdout.write(`${signal} received; closing the API server.\n`);
  server.close(async (error) => {
    await disconnectPrisma();
    if (error) {
      process.stderr.write(`${error.message}\n`);
      process.exitCode = 1;
    }
  });
}

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));
