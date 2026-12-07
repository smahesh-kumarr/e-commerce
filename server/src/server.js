const http = require('http');
const app = require('./app');
const config = require('./shared/config');
const logger = require('./shared/logger');
const { connectDB, disconnectDB } = require('./shared/db');

let server;
let isShuttingDown = false;

const shutdown = async (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;
  logger.info('graceful_shutdown_started', { signal });

  const forceExitTimer = setTimeout(() => {
    logger.error('graceful_shutdown_timeout', { signal });
    process.exit(1);
  }, 10000);
  forceExitTimer.unref();

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
      logger.info('http_server_closed');
    }
    await disconnectDB();
    logger.info('graceful_shutdown_complete');
    process.exit(0);
  } catch (err) {
    logger.error('graceful_shutdown_error', { error: err.message });
    process.exit(1);
  }
};

const start = async () => {
  try {
    await connectDB();
    server = http.createServer(app);
    server.listen(config.port, () => {
      logger.info('server_listening', {
        port: config.port,
        env: config.nodeEnv,
      });
    });

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (err) {
    logger.error('server_startup_failed', { error: err.message });
    process.exit(1);
  }
};

start();
